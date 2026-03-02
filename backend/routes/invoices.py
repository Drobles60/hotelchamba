from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from database import db
from auth import get_current_user
from models import InvoiceInput, PaymentInput
import uuid
from datetime import datetime, timezone
import io

router = APIRouter(prefix="/api/invoices", tags=["invoices"])


async def _build_invoice(reservation_id: str):
    """Build or retrieve a full invoice with line items, service charges, and payments."""
    reservation = await db.reservations.find_one({"id": reservation_id}, {"_id": 0})
    if not reservation:
        raise HTTPException(404, "Reserva no encontrada")

    settings = await db.settings.find_one({"id": "hotel_settings"}, {"_id": 0})
    tax_rate = settings.get("tax_rate", 19.0) if settings else 19.0

    # Get or create invoice
    invoice = await db.invoices.find_one({"reservation_id": reservation_id}, {"_id": 0})

    # Calculate room charges
    room_subtotal = reservation.get("total_price", 0)

    # Get service charges
    service_charges = await db.service_charges.find(
        {"reservation_id": reservation_id}, {"_id": 0}
    ).to_list(200)
    services_subtotal = sum(sc.get("total", sc["quantity"] * sc["unit_price"]) for sc in service_charges)

    # Get consumptions for the room
    room_doc = await db.rooms.find_one({"id": reservation.get("room_id", "")}, {"_id": 0})
    consumptions = []
    consumptions_subtotal = 0
    if room_doc:
        consumptions = await db.consumptions.find(
            {"room_id": room_doc["id"]}, {"_id": 0}
        ).to_list(500)
        consumptions_subtotal = sum(c.get("total", 0) for c in consumptions)
    else:
        consumptions = await db.consumptions.find(
            {"reservation_id": reservation_id}, {"_id": 0}
        ).to_list(500)
        consumptions_subtotal = sum(c.get("total", 0) for c in consumptions)

    # Build line items
    line_items = []

    # Room nights line item
    if room_subtotal > 0:
        # Try to get pricing breakdown
        rate = await db.rates.find_one({"room_type_id": reservation.get("room_type_id")}, {"_id": 0})
        room_type = await db.room_types.find_one({"id": reservation.get("room_type_id")}, {"_id": 0})
        room_type_name = room_type["name"] if room_type else "Habitación"

        check_in = reservation.get("check_in", "")
        check_out = reservation.get("check_out", "")
        try:
            from datetime import datetime as dt
            nights = (dt.strptime(check_out, "%Y-%m-%d") - dt.strptime(check_in, "%Y-%m-%d")).days
        except Exception:
            nights = 1

        avg_per_night = round(room_subtotal / nights, 0) if nights > 0 else room_subtotal

        line_items.append({
            "type": "room",
            "description": f"{room_type_name} - {nights} noche(s)",
            "detail": f"{check_in} al {check_out}",
            "quantity": nights,
            "unit_price": avg_per_night,
            "total": room_subtotal
        })

    # Service charge line items
    for sc in service_charges:
        line_items.append({
            "type": "service",
            "id": sc["id"],
            "description": sc["description"],
            "detail": sc.get("category", "servicio"),
            "quantity": sc["quantity"],
            "unit_price": sc["unit_price"],
            "total": sc.get("total", sc["quantity"] * sc["unit_price"])
        })

    # Consumption line items
    for c in consumptions:
        line_items.append({
            "type": "consumption",
            "id": c["id"],
            "description": c["product_name"],
            "detail": c.get("category", "consumo"),
            "quantity": c["quantity"],
            "unit_price": c["unit_price"],
            "total": c.get("total", c["quantity"] * c["unit_price"])
        })

    subtotal = room_subtotal + services_subtotal + consumptions_subtotal
    discount = invoice.get("discount", 0) if invoice else 0
    tax_amount = round((subtotal - discount) * tax_rate / 100, 0)
    total = subtotal - discount + tax_amount

    if not invoice:
        invoice = {
            "id": str(uuid.uuid4()),
            "reservation_id": reservation_id,
            "subtotal": subtotal,
            "room_subtotal": room_subtotal,
            "services_subtotal": services_subtotal,
            "consumptions_subtotal": consumptions_subtotal,
            "tax_rate": tax_rate,
            "tax_amount": tax_amount,
            "discount": discount,
            "total": total,
            "status": "pendiente",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.invoices.insert_one(invoice)
        invoice.pop("_id", None)
    else:
        # Update invoice totals
        update_data = {
            "subtotal": subtotal,
            "room_subtotal": room_subtotal,
            "services_subtotal": services_subtotal,
            "consumptions_subtotal": consumptions_subtotal,
            "tax_amount": tax_amount,
            "total": total
        }
        await db.invoices.update_one({"id": invoice["id"]}, {"$set": update_data})
        invoice.update(update_data)

    # Get payments
    payments = await db.payments.find({"invoice_id": invoice["id"]}, {"_id": 0}).to_list(100)
    paid = sum(p["amount"] for p in payments)

    # Update payment status
    if paid >= total and total > 0:
        new_status = "pagado"
    elif paid > 0:
        new_status = "parcial"
    else:
        new_status = "pendiente"

    if invoice.get("status") != new_status:
        await db.invoices.update_one({"id": invoice["id"]}, {"$set": {"status": new_status}})
        invoice["status"] = new_status

    # Get room info
    room = None
    if reservation.get("room_id"):
        room = await db.rooms.find_one({"id": reservation["room_id"]}, {"_id": 0})

    return {
        **invoice,
        "line_items": line_items,
        "service_charges": service_charges,
        "paid": paid,
        "balance": total - paid,
        "payments": payments,
        "reservation": reservation,
        "room": room,
        "settings": settings
    }


@router.get("/{reservation_id}")
async def get_invoice(reservation_id: str, user=Depends(get_current_user)):
    return await _build_invoice(reservation_id)


@router.put("/{id}")
async def update_invoice(id: str, data: InvoiceInput, user=Depends(get_current_user)):
    update = {"discount": data.discount}
    res = await db.invoices.update_one({"id": id}, {"$set": update})
    if res.matched_count == 0:
        raise HTTPException(404, "Factura no encontrada")
    inv = await db.invoices.find_one({"id": id}, {"_id": 0})
    if inv:
        return await _build_invoice(inv["reservation_id"])
    return inv


@router.post("/payments", status_code=201)
async def create_payment(data: PaymentInput, user=Depends(get_current_user)):
    invoice = await db.invoices.find_one({"id": data.invoice_id}, {"_id": 0})
    if not invoice:
        raise HTTPException(404, "Factura no encontrada")

    doc = data.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["date"] = datetime.now(timezone.utc).isoformat()
    doc["created_by"] = user.get("id", "")
    await db.payments.insert_one(doc)
    doc.pop("_id", None)

    # Update status
    payments = await db.payments.find({"invoice_id": data.invoice_id}, {"_id": 0}).to_list(100)
    paid = sum(p["amount"] for p in payments)
    total = invoice.get("total", 0)

    if paid >= total and total > 0:
        await db.invoices.update_one({"id": data.invoice_id}, {"$set": {"status": "pagado"}})
    elif paid > 0:
        await db.invoices.update_one({"id": data.invoice_id}, {"$set": {"status": "parcial"}})

    return doc


@router.get("/{reservation_id}/pdf")
async def export_pdf(reservation_id: str, user=Depends(get_current_user)):
    data = await _build_invoice(reservation_id)

    from fpdf import FPDF

    pdf = FPDF()
    pdf.add_page()
    pdf.set_auto_page_break(auto=True, margin=15)

    settings = data.get("settings") or {}
    hotel_name = settings.get("hotel_name", "Casa Alma")
    address = settings.get("address", "NIT: 900.123.456-7 | Cartagena, Colombia")
    phone = settings.get("phone", "+57 (605) 123-4567")
    email = settings.get("email", "info@casaalma.com")
    logo_url = settings.get("logo_url")
    res = data.get("reservation", {})

    # Logo and Header
    if logo_url:
        try:
            # Try to add logo (FPDF supports local paths or URLs if configured, but let's be safe)
            # For simplicity in this mock server, we try to use it directly
            pdf.image(logo_url, 10, 8, 33)
            pdf.set_font("Helvetica", "B", 22)
            pdf.cell(40) # Spacer for logo
            pdf.cell(0, 12, hotel_name, ln=True, align="L")
        except Exception:
            pdf.set_font("Helvetica", "B", 22)
            pdf.cell(0, 12, hotel_name, ln=True, align="C")
    else:
        pdf.set_font("Helvetica", "B", 22)
        pdf.cell(0, 12, hotel_name, ln=True, align="C")

    pdf.set_font("Helvetica", "", 10)
    header_align = "L" if logo_url else "C"
    if logo_url: pdf.cell(40) # Spacer
    pdf.cell(0, 6, address, ln=True, align=header_align)
    if logo_url: pdf.cell(40) # Spacer
    pdf.cell(0, 6, f"Tel: {phone} | {email}", ln=True, align=header_align)
    pdf.ln(6)

    # Invoice title
    pdf.set_draw_color(192, 86, 33)
    pdf.set_line_width(0.8)
    pdf.line(10, pdf.get_y(), 200, pdf.get_y())

    pdf.ln(4)
    pdf.set_font("Helvetica", "B", 16)
    pdf.cell(0, 10, "FACTURA", ln=True, align="C")
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(0, 6, f"Factura No: {data['id'][:8].upper()}", ln=True, align="C")
    pdf.cell(0, 6, f"Fecha: {datetime.now(timezone.utc).strftime('%d/%m/%Y')}", ln=True, align="C")
    pdf.ln(6)

    # Guest info
    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(0, 7, "DATOS DEL HUESPED", ln=True)
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(95, 6, f"Nombre: {res.get('guest_name', 'N/A')}")
    pdf.cell(95, 6, f"Email: {res.get('guest_email', 'N/A')}", ln=True)
    pdf.cell(95, 6, f"Telefono: {res.get('guest_phone', 'N/A')}")
    pdf.cell(95, 6, f"Documento: {res.get('guest_document_type', '')} {res.get('guest_document_number', '')}", ln=True)
    pdf.cell(95, 6, f"Check-in: {res.get('check_in', 'N/A')}")
    pdf.cell(95, 6, f"Check-out: {res.get('check_out', 'N/A')}", ln=True)
    room = data.get("room")
    if room:
        pdf.cell(0, 6, f"Habitacion: {room.get('number', 'N/A')}", ln=True)
    pdf.ln(4)

    # Line items table
    pdf.set_draw_color(192, 86, 33)
    pdf.line(10, pdf.get_y(), 200, pdf.get_y())
    pdf.ln(2)
    pdf.set_font("Helvetica", "B", 10)
    pdf.cell(80, 7, "Descripcion")
    pdf.cell(25, 7, "Cant.", align="C")
    pdf.cell(40, 7, "Precio Unit.", align="R")
    pdf.cell(40, 7, "Total", align="R", ln=True)
    pdf.line(10, pdf.get_y(), 200, pdf.get_y())
    pdf.ln(1)

    pdf.set_font("Helvetica", "", 10)
    for item in data.get("line_items", []):
        desc = item["description"][:40]
        pdf.cell(80, 6, desc)
        pdf.cell(25, 6, str(item["quantity"]), align="C")
        pdf.cell(40, 6, f"$ {item['unit_price']:,.0f}", align="R")
        pdf.cell(40, 6, f"$ {item['total']:,.0f}", align="R", ln=True)

    pdf.ln(2)
    pdf.line(10, pdf.get_y(), 200, pdf.get_y())
    pdf.ln(3)

    # Totals
    x_label = 120
    x_val = 160
    w_val = 40

    pdf.set_font("Helvetica", "", 10)
    pdf.cell(x_label, 6, "")
    pdf.cell(30, 6, "Subtotal:")
    pdf.cell(w_val, 6, f"$ {data['subtotal']:,.0f}", align="R", ln=True)

    if data.get("discount", 0) > 0:
        pdf.cell(x_label, 6, "")
        pdf.cell(30, 6, "Descuento:")
        pdf.cell(w_val, 6, f"- $ {data['discount']:,.0f}", align="R", ln=True)

    pdf.cell(x_label, 6, "")
    pdf.cell(30, 6, f"IVA ({data.get('tax_rate', 19)}%):")
    pdf.cell(w_val, 6, f"$ {data['tax_amount']:,.0f}", align="R", ln=True)

    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(x_label, 8, "")
    pdf.cell(30, 8, "TOTAL:")
    pdf.cell(w_val, 8, f"$ {data['total']:,.0f} COP", align="R", ln=True)

    # Payments
    payments = data.get("payments", [])
    if payments:
        pdf.ln(4)
        pdf.set_font("Helvetica", "B", 11)
        pdf.cell(0, 7, "PAGOS REGISTRADOS", ln=True)
        pdf.set_font("Helvetica", "", 10)
        for p in payments:
            date_str = p.get("date", "")[:10]
            pdf.cell(60, 6, f"{p['method'].capitalize()}")
            pdf.cell(40, 6, date_str)
            pdf.cell(40, 6, f"$ {p['amount']:,.0f}", align="R", ln=True)

        pdf.ln(2)
        pdf.set_font("Helvetica", "B", 10)
        pdf.cell(x_label, 6, "")
        pdf.cell(30, 6, "Pagado:")
        pdf.cell(w_val, 6, f"$ {data['paid']:,.0f}", align="R", ln=True)
        pdf.cell(x_label, 6, "")
        pdf.cell(30, 6, "Saldo:")
        pdf.cell(w_val, 6, f"$ {data['balance']:,.0f}", align="R", ln=True)

    # Footer
    pdf.ln(10)
    pdf.set_font("Helvetica", "I", 8)
    pdf.cell(0, 5, f"{hotel_name} - Gracias por su preferencia", ln=True, align="C")
    cancellation = settings.get("cancellation_policy", "")
    if cancellation:
        pdf.cell(0, 5, cancellation, ln=True, align="C")

    # Output
    buffer = io.BytesIO()
    pdf.output(buffer)
    buffer.seek(0)

    filename = f"factura_{data['id'][:8]}_{res.get('guest_name', 'guest').replace(' ', '_')}.pdf"

    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

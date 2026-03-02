from fastapi import APIRouter, Depends, HTTPException, Query
from database import db
from auth import get_current_user, require_role
from models import RoomInput, RoomStatusInput, AmenityAssignInput
from audit_helper import log_audit
import uuid
from datetime import datetime, timezone
from typing import Optional

router = APIRouter(prefix="/api/rooms", tags=["rooms"])


@router.get("")
async def list_rooms(
    status: Optional[str] = None,
    room_type_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    limit: int = 50,
    user=Depends(get_current_user)
):
    query = {}
    if status:
        query["status"] = status
    if room_type_id:
        query["room_type_id"] = room_type_id
    if search:
        query["number"] = {"$regex": search, "$options": "i"}

    total = await db.rooms.count_documents(query)
    skip = (page - 1) * limit
    items = await db.rooms.find(query, {"_id": 0}).skip(skip).limit(limit).to_list(limit)

    room_type_ids = list(set(r["room_type_id"] for r in items))
    types = await db.room_types.find({"id": {"$in": room_type_ids}}, {"_id": 0}).to_list(100)
    type_map = {t["id"]: t for t in types}

    for room in items:
        room["room_type"] = type_map.get(room["room_type_id"], {})
        # Get active reservation for this room
        active_res = await db.reservations.find_one(
            {"room_id": room["id"], "status": {"$in": ["confirmada", "en_curso"]}},
            {"_id": 0}
        )
        if active_res:
            room["current_guest"] = active_res.get("guest_name", "")
            room["current_reservation"] = {
                "id": active_res["id"],
                "guest_name": active_res.get("guest_name", ""),
                "guest_email": active_res.get("guest_email", ""),
                "guest_phone": active_res.get("guest_phone", ""),
                "guest_document_type": active_res.get("guest_document_type", "CC"),
                "guest_document_number": active_res.get("guest_document_number", ""),
                "check_in": active_res.get("check_in", ""),
                "check_out": active_res.get("check_out", ""),
                "status": active_res.get("status", ""),
                "notes": active_res.get("notes", ""),
                "total_price": active_res.get("total_price", 0),
            }
        else:
            room["current_guest"] = ""
            room["current_reservation"] = None

    return {"items": items, "total": total, "page": page, "limit": limit}


@router.get("/{id}")
async def get_room(id: str, user=Depends(get_current_user)):
    room = await db.rooms.find_one({"id": id}, {"_id": 0})
    if not room:
        raise HTTPException(404, "Habitación no encontrada")

    room_type = await db.room_types.find_one({"room_type_id": room["room_type_id"]}, {"_id": 0})
    room["room_type"] = room_type or {}

    links = await db.room_amenities.find({"room_id": id}, {"_id": 0}).to_list(100)
    amenity_ids = [l["amenity_id"] for l in links]
    if amenity_ids:
        amenities = await db.amenities.find({"id": {"$in": amenity_ids}}, {"_id": 0}).to_list(100)
        room["amenities"] = amenities
    else:
        type_links = await db.room_type_amenities.find(
            {"room_type_id": room["room_type_id"]}, {"_id": 0}
        ).to_list(100)
        type_amenity_ids = [l["amenity_id"] for l in type_links]
        if type_amenity_ids:
            amenities = await db.amenities.find(
                {"id": {"$in": type_amenity_ids}}, {"_id": 0}
            ).to_list(100)
            room["amenities"] = amenities
            room["amenities_from_type"] = True
        else:
            room["amenities"] = []

    return room


@router.post("")
async def create_room(data: RoomInput, user=Depends(require_role("admin"))):
    existing = await db.rooms.find_one({"number": data.number})
    if existing:
        raise HTTPException(400, f"La habitación {data.number} ya existe")
    doc = data.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.rooms.insert_one(doc)
    doc.pop("_id", None)
    return doc


@router.put("/{id}")
async def update_room(id: str, data: RoomInput, user=Depends(require_role("admin"))):
    result = await db.room_types.find_one({"id": data.room_type_id})
    if not result:
        raise HTTPException(400, "Tipo de habitación no válido")
    update = data.model_dump()
    res = await db.rooms.update_one({"id": id}, {"$set": update})
    if res.matched_count == 0:
        raise HTTPException(404, "Habitación no encontrada")
    updated = await db.rooms.find_one({"id": id}, {"_id": 0})
    return updated


@router.put("/{id}/status")
async def update_room_status(id: str, data: RoomStatusInput, user=Depends(get_current_user)):
    valid = ["disponible", "reservada", "ocupada", "limpieza", "mantenimiento"]
    if data.status not in valid:
        raise HTTPException(400, f"Estado inválido. Opciones: {', '.join(valid)}")
    room = await db.rooms.find_one({"id": id}, {"_id": 0})
    if not room:
        raise HTTPException(404, "Habitación no encontrada")
    old_status = room.get("status", "")
    update_data = {"status": data.status}
    if data.guest_count is not None:
        update_data["current_guests"] = data.guest_count
    
    await db.rooms.update_one({"id": id}, {"$set": update_data})
    await log_audit(user["id"], user["name"], "cambiar_estado_habitacion", "room", id,
                    {"room": room.get("number", ""), "old_status": old_status, "new_status": data.status, "guests": data.guest_count})
    return {"message": "Estado actualizado"}


@router.put("/{id}/amenities")
async def set_room_amenities(id: str, data: AmenityAssignInput, user=Depends(require_role("admin"))):
    await db.room_amenities.delete_many({"room_id": id})
    docs = [
        {"id": str(uuid.uuid4()), "room_id": id, "amenity_id": aid}
        for aid in data.amenity_ids
    ]
    if docs:
        await db.room_amenities.insert_many(docs)
    return {"message": "Amenities actualizados"}


@router.delete("/{id}")
async def delete_room(id: str, user=Depends(require_role("admin"))):
    result = await db.rooms.delete_one({"id": id})
    if result.deleted_count == 0:
        raise HTTPException(404, "No encontrado")
    await db.room_amenities.delete_many({"room_id": id})
    return {"message": "Eliminado"}

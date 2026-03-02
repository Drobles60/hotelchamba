from fastapi import APIRouter, Depends, HTTPException
from database import db
from auth import require_role
from models import ExpenseInput
from datetime import datetime, timezone
import uuid

router = APIRouter(prefix="/api/reports", tags=["reports"])

@router.get("/summary")
async def get_financial_summary(user=Depends(require_role("admin", "reception"))):
    # Calculate Income (Sum of all paid invoices)
    # Note: In a real app we'd aggregate only "pagado" invoices. The mock DB aggregation is basic, so we'll fetch and sum.
    invoices = await db.invoices.find({"status": "pagado"}).to_list()
    total_income = sum(inv.get("total", 0) for inv in invoices)

    # Calculate Expenses
    expenses = await db.expenses.find().to_list()
    total_expenses = sum(exp.get("amount", 0) for exp in expenses)

    return {
        "total_income": total_income,
        "total_expenses": total_expenses,
        "net_profit": total_income - total_expenses
    }

@router.get("/expenses")
async def get_expenses(user=Depends(require_role("admin", "reception"))):
    expenses = await db.expenses.find().sort("date", -1).to_list()
    return expenses

@router.post("/expenses")
async def create_expense(expense: ExpenseInput, user=Depends(require_role("admin"))):
    doc = expense.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    doc["created_by"] = user["name"]
    await db.expenses.insert_one(doc)
    doc.pop("_id", None)
    return doc

@router.delete("/expenses/{expense_id}")
async def delete_expense(expense_id: str, user=Depends(require_role("admin"))):
    await db.expenses.delete_one({"id": expense_id})
    return {"message": "Gasto eliminado"}

@router.get("/daily-cash")
async def get_daily_cash_register(user=Depends(require_role("admin", "reception"))):
    # A simple aggregation of payments grouped by payment method
    payments = await db.payments.find().to_list()
    
    register = {}
    total = 0
    for p in payments:
        method = p.get("method", "desconocido")
        amount = p.get("amount", 0)
        register[method] = register.get(method, 0) + amount
        total += amount

    return {
        "breakdown": register,
        "total": total
    }

@router.get("/chart-data")
async def get_chart_data(user=Depends(require_role("admin", "reception"))):
    # This mock endpoint will aggregate income (from invoices) and expenses by date.
    # In a real scenario, this involves complex MongoDB aggregations. Here we do it in Python for the mock.
    
    invoices = await db.invoices.find({"status": "pagado"}).to_list()
    expenses = await db.expenses.find().to_list()

    data_map = {}

    # Aggregate Income
    for inv in invoices:
        # Simplification: use created_at as income date (in real app, use payment date or checkout date)
        date_str = inv.get("created_at", "").split("T")[0]
        if not date_str: continue
        if date_str not in data_map:
            data_map[date_str] = {"date": date_str, "ingresos": 0, "egresos": 0}
        data_map[date_str]["ingresos"] += inv.get("total", 0)

    # Aggregate Expenses
    for exp in expenses:
        date_str = exp.get("date", "").split("T")[0]
        if not date_str: continue
        if date_str not in data_map:
            data_map[date_str] = {"date": date_str, "ingresos": 0, "egresos": 0}
        data_map[date_str]["egresos"] += exp.get("amount", 0)

    # Sort by date
    sorted_data = [data_map[k] for k in sorted(data_map.keys())]
    
    # If empty, provide some dummy data for the chart to look good initially
    if not sorted_data:
        today = datetime.now().strftime("%Y-%m-%d")
        sorted_data = [
            {"date": "2024-01-01", "ingresos": 1500000, "egresos": 400000},
            {"date": "2024-01-02", "ingresos": 2000000, "egresos": 150000},
            {"date": "2024-01-03", "ingresos": 1200000, "egresos": 800000},
            {"date": today, "ingresos": 3000000, "egresos": 200000}
        ]

    return sorted_data

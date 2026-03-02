from fastapi import APIRouter, Depends
from database import db
from auth import get_current_user, require_role
from models import SettingsInput

router = APIRouter(prefix="/api/settings", tags=["settings"])


@router.get("")
async def get_settings(user=Depends(get_current_user)):
    settings = await db.settings.find_one({"id": "hotel_settings"}, {"_id": 0})
    if not settings:
        settings = {
            "id": "hotel_settings",
            "hotel_name": "Casa Alma",
            "tax_rate": 19.0,
            "currency": "COP",
            "check_in_time": "15:00",
            "check_out_time": "12:00",
            "cancellation_policy": "Cancelación gratuita hasta 24 horas antes del check-in"
        }
        await db.settings.insert_one(settings)
        settings.pop("_id", None)
    return settings


@router.put("")
async def update_settings(data: SettingsInput, user=Depends(require_role("admin", "reception"))):

    update = data.model_dump()
    await db.settings.update_one(
        {"id": "hotel_settings"},
        {"$set": update},
        upsert=True
    )
    return await db.settings.find_one({"id": "hotel_settings"}, {"_id": 0})

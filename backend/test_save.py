import asyncio
import os
from database import db
from models import SettingsInput

async def test():
    print("Testing settings update...")
    data = {
        "hotel_name": "Tiki Tiki",
        "tax_rate": 0.0,
        "currency": "COP",
        "id": "hotel_settings" # Extra field from frontend
    }
    
    # Simulate Pydantic validation
    try:
        settings_input = SettingsInput(**data)
        update = settings_input.model_dump()
        print(f"Validated update: {update}")
    except Exception as e:
        print(f"Validation error: {e}")
        return

    # Simulate update_one
    try:
        res = await db.settings.update_one(
            {"id": "hotel_settings"},
            {"$set": update},
            upsert=True
        )
        print(f"Update response: {res.modified_count}, {res.matched_count}")
        
        saved = await db.settings.find_one({"id": "hotel_settings"}, {"_id": 0})
        print(f"Saved data: {saved}")
    except Exception as e:
        print(f"Database error: {e}")

if __name__ == "__main__":
    asyncio.run(test())

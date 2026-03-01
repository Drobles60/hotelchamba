from database import db
import bcrypt
import uuid
import asyncio
from datetime import datetime, timezone

async def seed():
    print("Seeding database...")

    # Admin user
    admin_hash = bcrypt.hashpw("admin123".encode(), bcrypt.gensalt()).decode()
    await db.users.insert_one({
        "id": str(uuid.uuid4()),
        "email": "admin@casaalma.com",
        "password_hash": admin_hash,
        "name": "Administrador",
        "role": "admin",
        "created_at": datetime.now(timezone.utc).isoformat()
    })

    recep_hash = bcrypt.hashpw("recepcion123".encode(), bcrypt.gensalt()).decode()
    await db.users.insert_one({
        "id": str(uuid.uuid4()),
        "email": "recepcion@casaalma.com",
        "password_hash": recep_hash,
        "name": "Recepcionista",
        "role": "reception",
        "created_at": datetime.now(timezone.utc).isoformat()
    })

    # Room types
    types = [
        {"id": "rt-suite", "name": "Suite Premium", "description": "Suite de lujo con vista panorámica, sala de estar y baño con jacuzzi", "base_capacity": 2, "image_url": "https://images.pexels.com/photos/13722872/pexels-photo-13722872.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
        {"id": "rt-doble", "name": "Habitación Doble", "description": "Habitación cómoda con cama doble, ideal para parejas", "base_capacity": 2, "image_url": "https://images.pexels.com/photos/32418082/pexels-photo-32418082.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
        {"id": "rt-individual", "name": "Habitación Individual", "description": "Habitación acogedora con cama individual, perfecta para viajeros", "base_capacity": 1, "image_url": "https://images.unsplash.com/photo-1614568112072-770f89361490?crop=entropy&cs=srgb&fm=jpg&q=85"},
        {"id": "rt-familiar", "name": "Suite Familiar", "description": "Amplia suite con espacio para toda la familia, dos camas dobles", "base_capacity": 4, "image_url": "https://images.unsplash.com/photo-1683636799861-4372af89d47b?crop=entropy&cs=srgb&fm=jpg&q=85"},
    ]
    for t in types:
        t["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.room_types.insert_many(types)

    # Amenities
    amenities = [
        {"id": "am-jacuzzi", "name": "Jacuzzi", "icon": "bath", "category": "baño", "description": "Jacuzzi privado en la habitación"},
        {"id": "am-cama-doble", "name": "Cama Doble", "icon": "bed-double", "category": "dormitorio", "description": "Cama doble king size"},
        {"id": "am-minibar", "name": "Minibar", "icon": "wine", "category": "entretenimiento", "description": "Minibar surtido con bebidas y snacks"},
        {"id": "am-tv", "name": "TV Smart", "icon": "tv", "category": "entretenimiento", "description": "TV Smart 55 pulgadas"},
        {"id": "am-aire", "name": "Aire Acondicionado", "icon": "thermometer-snowflake", "category": "confort", "description": "Aire acondicionado con control individual"},
        {"id": "am-wifi", "name": "WiFi", "icon": "wifi", "category": "servicios", "description": "WiFi de alta velocidad"},
        {"id": "am-caja-fuerte", "name": "Caja Fuerte", "icon": "lock", "category": "seguridad", "description": "Caja fuerte digital en la habitación"},
        {"id": "am-balcon", "name": "Balcón", "icon": "fence", "category": "vistas", "description": "Balcón privado con vista"},
        {"id": "am-vista-mar", "name": "Vista al Mar", "icon": "waves", "category": "vistas", "description": "Vista panorámica al mar"},
        {"id": "am-cafetera", "name": "Cafetera", "icon": "coffee", "category": "servicios", "description": "Cafetera con cápsulas de cortesía"},
    ]
    for a in amenities:
        a["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.amenities.insert_many(amenities)

    # Room type amenity templates
    templates = [
        ("rt-suite", ["am-jacuzzi", "am-cama-doble", "am-minibar", "am-tv", "am-aire", "am-wifi", "am-caja-fuerte", "am-balcon", "am-vista-mar", "am-cafetera"]),
        ("rt-doble", ["am-cama-doble", "am-tv", "am-aire", "am-wifi", "am-cafetera"]),
        ("rt-individual", ["am-tv", "am-aire", "am-wifi"]),
        ("rt-familiar", ["am-cama-doble", "am-tv", "am-aire", "am-wifi", "am-minibar", "am-caja-fuerte"]),
    ]
    for rt_id, am_ids in templates:
        for am_id in am_ids:
            await db.room_type_amenities.insert_one({
                "id": str(uuid.uuid4()), "room_type_id": rt_id, "amenity_id": am_id
            })

    # Rooms
    rooms = [
        {"number": "101", "floor": 1, "room_type_id": "rt-individual", "capacity": 1, "status": "disponible"},
        {"number": "102", "floor": 1, "room_type_id": "rt-individual", "capacity": 1, "status": "disponible"},
        {"number": "103", "floor": 1, "room_type_id": "rt-doble", "capacity": 2, "status": "disponible"},
        {"number": "104", "floor": 1, "room_type_id": "rt-individual", "capacity": 1, "status": "disponible"},
        {"number": "105", "floor": 1, "room_type_id": "rt-doble", "capacity": 2, "status": "disponible"},
        {"number": "106", "floor": 1, "room_type_id": "rt-doble", "capacity": 2, "status": "disponible"},
        {"number": "107", "floor": 1, "room_type_id": "rt-familiar", "capacity": 4, "status": "disponible"},
        {"number": "201", "floor": 2, "room_type_id": "rt-doble", "capacity": 2, "status": "disponible"},
        {"number": "202", "floor": 2, "room_type_id": "rt-doble", "capacity": 2, "status": "disponible"},
        {"number": "203", "floor": 2, "room_type_id": "rt-familiar", "capacity": 4, "status": "disponible"},
        {"number": "204", "floor": 2, "room_type_id": "rt-individual", "capacity": 1, "status": "disponible"},
        {"number": "205", "floor": 2, "room_type_id": "rt-doble", "capacity": 2, "status": "disponible"},
        {"number": "206", "floor": 2, "room_type_id": "rt-familiar", "capacity": 4, "status": "disponible"},
        {"number": "207", "floor": 2, "room_type_id": "rt-suite", "capacity": 2, "status": "disponible"},
        {"number": "301", "floor": 3, "room_type_id": "rt-suite", "capacity": 2, "status": "disponible"},
        {"number": "302", "floor": 3, "room_type_id": "rt-suite", "capacity": 2, "status": "disponible"},
        {"number": "303", "floor": 3, "room_type_id": "rt-familiar", "capacity": 4, "status": "disponible"},
        {"number": "304", "floor": 3, "room_type_id": "rt-suite", "capacity": 2, "status": "disponible"},
        {"number": "305", "floor": 3, "room_type_id": "rt-doble", "capacity": 2, "status": "disponible"},
        {"number": "306", "floor": 3, "room_type_id": "rt-suite", "capacity": 2, "status": "disponible"},
        {"number": "307", "floor": 3, "room_type_id": "rt-familiar", "capacity": 4, "status": "disponible"},
        {"number": "401", "floor": 4, "room_type_id": "rt-suite", "capacity": 2, "status": "disponible"},
        {"number": "402", "floor": 4, "room_type_id": "rt-suite", "capacity": 2, "status": "disponible"},
        {"number": "403", "floor": 4, "room_type_id": "rt-suite", "capacity": 2, "status": "disponible"},
        {"number": "404", "floor": 4, "room_type_id": "rt-doble", "capacity": 2, "status": "disponible"},
        {"number": "405", "floor": 4, "room_type_id": "rt-familiar", "capacity": 4, "status": "disponible"},
        {"number": "406", "floor": 4, "room_type_id": "rt-suite", "capacity": 2, "status": "disponible"},
        {"number": "407", "floor": 4, "room_type_id": "rt-suite", "capacity": 2, "status": "disponible"},
        {"number": "408", "floor": 4, "room_type_id": "rt-familiar", "capacity": 4, "status": "disponible"}
    ]
    for r in rooms:
        r["id"] = str(uuid.uuid4())
        r["notes"] = ""
        r["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.rooms.insert_many(rooms)

    # Rates (COP)
    rates = [
        {"id": str(uuid.uuid4()), "room_type_id": "rt-suite", "base_price": 450000, "weekend_price": 550000},
        {"id": str(uuid.uuid4()), "room_type_id": "rt-doble", "base_price": 250000, "weekend_price": 300000},
        {"id": str(uuid.uuid4()), "room_type_id": "rt-individual", "base_price": 150000, "weekend_price": 180000},
        {"id": str(uuid.uuid4()), "room_type_id": "rt-familiar", "base_price": 380000, "weekend_price": 450000},
    ]
    for r in rates:
        r["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.rates.insert_many(rates)

    # Seasons
    await db.seasons.insert_many([
        {
            "id": str(uuid.uuid4()), "name": "Temporada Alta - Diciembre",
            "start_date": "2025-12-15", "end_date": "2026-01-15",
            "multiplier": 1.5, "fixed_price": 0, "is_active": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()), "name": "Semana Santa 2026",
            "start_date": "2026-03-29", "end_date": "2026-04-05",
            "multiplier": 1.3, "fixed_price": 0, "is_active": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
    ])

    # Settings
    await db.settings.insert_one({
        "id": "hotel_settings",
        "hotel_name": "Casa Alma",
        "tax_rate": 19.0,
        "currency": "COP",
        "check_in_time": "15:00",
        "check_out_time": "12:00",
        "cancellation_policy": "Cancelación gratuita hasta 24 horas antes del check-in"
    })

    # Products catalog
    products = [
        {"id": str(uuid.uuid4()), "name": "Agua botella 600ml", "category": "minibar", "price": 5000, "description": "Agua mineral sin gas", "is_active": True},
        {"id": str(uuid.uuid4()), "name": "Cerveza nacional", "category": "minibar", "price": 8000, "description": "Cerveza colombiana", "is_active": True},
        {"id": str(uuid.uuid4()), "name": "Cerveza importada", "category": "minibar", "price": 12000, "description": "Cerveza importada premium", "is_active": True},
        {"id": str(uuid.uuid4()), "name": "Gaseosa", "category": "minibar", "price": 5000, "description": "Gaseosa 350ml", "is_active": True},
        {"id": str(uuid.uuid4()), "name": "Jugo natural", "category": "minibar", "price": 6000, "description": "Jugo de fruta natural", "is_active": True},
        {"id": str(uuid.uuid4()), "name": "Snack/Papas", "category": "minibar", "price": 7000, "description": "Paquete de snacks", "is_active": True},
        {"id": str(uuid.uuid4()), "name": "Vino copa", "category": "minibar", "price": 15000, "description": "Copa de vino tinto o blanco", "is_active": True},
        {"id": str(uuid.uuid4()), "name": "Desayuno buffet", "category": "restaurante", "price": 35000, "description": "Desayuno buffet completo", "is_active": True},
        {"id": str(uuid.uuid4()), "name": "Almuerzo ejecutivo", "category": "restaurante", "price": 28000, "description": "Almuerzo del día", "is_active": True},
        {"id": str(uuid.uuid4()), "name": "Cena a la carta", "category": "restaurante", "price": 45000, "description": "Cena en restaurante", "is_active": True},
        {"id": str(uuid.uuid4()), "name": "Café/Aromática", "category": "restaurante", "price": 5000, "description": "Bebida caliente", "is_active": True},
        {"id": str(uuid.uuid4()), "name": "Lavado prenda", "category": "lavanderia", "price": 8000, "description": "Lavado por prenda", "is_active": True},
        {"id": str(uuid.uuid4()), "name": "Planchado prenda", "category": "lavanderia", "price": 5000, "description": "Planchado por prenda", "is_active": True},
        {"id": str(uuid.uuid4()), "name": "Lavado express", "category": "lavanderia", "price": 15000, "description": "Servicio express 2 horas", "is_active": True},
        {"id": str(uuid.uuid4()), "name": "Room service", "category": "room_service", "price": 10000, "description": "Cargo por servicio a habitación", "is_active": True},
        {"id": str(uuid.uuid4()), "name": "Amenidades extra", "category": "room_service", "price": 20000, "description": "Kit de amenidades adicional", "is_active": True},
        {"id": str(uuid.uuid4()), "name": "Toallas extra", "category": "room_service", "price": 5000, "description": "Juego de toallas adicional", "is_active": True},
        {"id": str(uuid.uuid4()), "name": "Parking/día", "category": "otros", "price": 25000, "description": "Estacionamiento por día", "is_active": True},
        {"id": str(uuid.uuid4()), "name": "Spa básico", "category": "otros", "price": 80000, "description": "Sesión de spa básica", "is_active": True},
        {"id": str(uuid.uuid4()), "name": "Late checkout", "category": "otros", "price": 50000, "description": "Salida tardía hasta las 16:00", "is_active": True},
    ]
    for p in products:
        p["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.products.insert_many(products)

    print("Seed completado exitosamente!")
    print("Admin: admin@casaalma.com / admin123")
    print("Recepción: recepcion@casaalma.com / recepcion123")


if __name__ == "__main__":
    asyncio.run(seed())

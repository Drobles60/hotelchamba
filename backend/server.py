from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI
from starlette.middleware.cors import CORSMiddleware
import os
import logging

from routes.auth_routes import router as auth_router
from routes.room_types import router as room_types_router
from routes.rooms import router as rooms_router
from routes.amenities import router as amenities_router
from routes.rates import router as rates_router
from routes.date_overrides import router as date_overrides_router
from routes.catalog import router as catalog_router
from routes.reservations import router as reservations_router
from routes.invoices import router as invoices_router
from routes.settings_routes import router as settings_router
from routes.dashboard import router as dashboard_router
from routes.service_charges import router as service_charges_router
from routes.products import router as products_router
from routes.consumptions import router as consumptions_router
from routes.housekeeping import router as housekeeping_router
from routes.audit_routes import router as audit_router
from routes.report_routes import router as reports_router

app = FastAPI(title="Casa Alma - Hotel Management API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(room_types_router)
app.include_router(rooms_router)
app.include_router(amenities_router)
app.include_router(rates_router)
app.include_router(date_overrides_router)
app.include_router(catalog_router)
app.include_router(reservations_router)
app.include_router(invoices_router)
app.include_router(settings_router)
app.include_router(dashboard_router)
app.include_router(service_charges_router)
app.include_router(products_router)
app.include_router(consumptions_router)
app.include_router(housekeeping_router)
app.include_router(audit_router)
app.include_router(reports_router)


from seed import seed

@app.on_event("startup")
async def startup_event():
    print("Running startup seed for mongomock...")
    await seed()

@app.get("/api")
async def root():
    return {"message": "Casa Alma Hotel API", "version": "1.0.0"}


logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

from pydantic import BaseModel
from typing import Optional, List


class LoginInput(BaseModel):
    email: str
    password: str


class RegisterInput(BaseModel):
    email: str
    password: str
    name: str
    role: str = "reception"


class RoomTypeInput(BaseModel):
    name: str
    description: str = ""
    base_capacity: int = 2
    image_url: str = ""


class RoomInput(BaseModel):
    number: str
    floor: int
    room_type_id: str
    capacity: int = 2
    status: str = "disponible"
    notes: str = ""


class RoomStatusInput(BaseModel):
    status: str
    guest_count: Optional[int] = None


class AmenityInput(BaseModel):
    name: str
    icon: str = "star"
    category: str = "general"
    description: str = ""


class AmenityAssignInput(BaseModel):
    amenity_ids: List[str]


class RateInput(BaseModel):
    room_type_id: str
    base_price: float
    weekend_price: float = 0


class ExpenseInput(BaseModel):
    category: str
    description: str
    amount: float
    date: str



class DateOverrideInput(BaseModel):
    date: str
    room_type_id: str
    price: float


class GuestInput(BaseModel):
    name: str
    email: str = ""
    phone: str = ""
    document_type: str = "CC"
    document_number: str = ""
    country: str = "Colombia"


class ReservationInput(BaseModel):
    guest_name: str
    guest_email: str = ""
    guest_phone: str = ""
    guest_document_type: str = "CC"
    guest_document_number: str = ""
    room_type_id: str
    room_id: str = ""
    check_in: str
    check_out: str
    notes: str = ""
    total_price: float = 0


class ReservationStatusInput(BaseModel):
    status: str
    room_id: str = ""


class InvoiceInput(BaseModel):
    reservation_id: str
    subtotal: float
    tax_rate: float = 19.0
    discount: float = 0


class PaymentInput(BaseModel):
    invoice_id: str
    method: str
    amount: float
    notes: str = ""


class ServiceChargeInput(BaseModel):
    reservation_id: str
    description: str
    category: str = "servicio"
    quantity: int = 1
    unit_price: float


class SettingsInput(BaseModel):
    id: Optional[str] = None
    hotel_name: str = "Casa Alma"

    tax_rate: float = 19.0
    currency: str = "COP"
    check_in_time: str = "15:00"
    check_out_time: str = "12:00"
    cancellation_policy: str = "Cancelación gratuita hasta 24 horas antes del check-in"
    address: str = ""
    phone: str = ""
    email: str = ""
    logo_url: str = ""
    facebook_url: str = ""
    instagram_url: str = ""
    primary_color: str = ""
    secondary_color: str = ""


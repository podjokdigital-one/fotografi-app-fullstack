from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone
from enum import Enum
from google.cloud import firestore # <-- NEW: Import library Firestore
import asyncio # <-- NEW: Import asyncio

# --- Initialization and Connection ---

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Configure Firestore connection
# FirestoreClient akan mencari kredensial secara otomatis dari lingkungan (Service Account Key)
try:
    # Menggunakan AsyncClient untuk operasi I/O yang tidak memblokir (asynchronous)
    # Ganti "fotografi-db" dengan ID database Firestore Anda jika Anda menggunakan database bernama.
    # Jika Anda hanya memiliki satu database default, Anda bisa menggunakan firestore.AsyncClient() tanpa argumen.
    db = firestore.AsyncClient() 
    print("Firestore connected successfully.")
except Exception as e:
    logging.error(f"FATAL: Failed to initialize Firestore: {e}")
    # Hentikan aplikasi jika database tidak dapat terhubung
    raise RuntimeError("Failed to connect to Firestore database.")

# Tentukan referensi koleksi (Collections)
COLLECTION_PACKAGES = db.collection('packages')
COLLECTION_BOOKINGS = db.collection('bookings')
COLLECTION_PAYMENTS = db.collection('payments')


# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Enums
class PaymentStatus(str, Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"

class BookingStatus(str, Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"


# --- Models ---
# Catatan: Firestore menggunakan id dokumen (doc_id) sebagai kunci unik,
# bukan field 'id' internal, namun kita pertahankan field 'id' untuk konsistensi Pydantic.

class Package(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    price: int
    features: List[str]
    description: str

class Booking(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    package_id: str
    package_name: str
    customer_name: str
    phone: str
    email: EmailStr
    address: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    status: BookingStatus = BookingStatus.PENDING

class Payment(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    booking_id: str
    amount: int
    virtual_account: str # Dummy VA number
    status: PaymentStatus = PaymentStatus.PENDING
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    paid_at: Optional[str] = None # When the payment was confirmed

class PaymentSimulation(BaseModel):
    payment_id: str
    success: bool = True # Simulate success or failure


# --- Helper Functions (Firestore Operations) ---

async def get_all_packages() -> List[Package]:
    # Menggunakan stream() untuk mendapatkan semua dokumen secara asynchronous
    packages_stream = COLLECTION_PACKAGES.stream()
    packages = []
    # Iterasi melalui stream dan ubah Firestore DocumentSnapshot menjadi dictionary
    async for doc in packages_stream:
        # Menambahkan Document ID sebagai field 'id' jika belum ada
        data = doc.to_dict()
        data['id'] = doc.id 
        packages.append(data)
        
    return [Package(**pkg) for pkg in packages]

async def get_package_by_id(package_id: str) -> Optional[Package]:
    # Mengambil satu dokumen berdasarkan Document ID
    doc_ref = COLLECTION_PACKAGES.document(package_id)
    package_doc = await doc_ref.get()
    
    if not package_doc.exists:
        return None
        
    data = package_doc.to_dict()
    data['id'] = package_doc.id
    return Package(**data)

async def create_new_booking(booking: Booking) -> Booking:
    # Menggunakan ID booking sebagai Document ID di Firestore
    # Menggunakan set() untuk membuat atau menimpa dokumen
    await COLLECTION_BOOKINGS.document(booking.id).set(booking.model_dump())
    return booking

async def get_booking_by_id(booking_id: str) -> Optional[Booking]:
    doc_ref = COLLECTION_BOOKINGS.document(booking_id)
    booking_doc = await doc_ref.get()
    
    if not booking_doc.exists:
        return None
        
    data = booking_doc.to_dict()
    data['id'] = booking_doc.id
    return Booking(**data)

async def create_new_payment(payment: Payment) -> Payment:
    # Menggunakan ID payment sebagai Document ID
    await COLLECTION_PAYMENTS.document(payment.id).set(payment.model_dump())
    return payment

async def get_payment_by_booking_id(booking_id: str) -> Optional[Payment]:
    # Firestore menggunakan query filter. 
    # Mencari dokumen payment di mana field 'booking_id' sama dengan yang diminta
    query = COLLECTION_PAYMENTS.where('booking_id', '==', booking_id)
    payments_stream = query.stream()
    
    # Hanya mengambil payment pertama yang ditemukan (seharusnya hanya ada satu)
    payments = [doc.to_dict() for doc in await payments_stream.to_list()]
    
    if not payments:
        return None
        
    data = payments[0]
    data['id'] = payments_stream.to_list()[0].id # Memastikan ID dokumen Firestore disertakan
    return Payment(**data)

async def update_payment_status(payment_id: str, status: PaymentStatus, paid_at: Optional[str] = None):
    payment_ref = COLLECTION_PAYMENTS.document(payment_id)
    update_data = {"status": status.value}
    if paid_at:
        update_data["paid_at"] = paid_at
    
    await payment_ref.update(update_data)

async def update_booking_status(booking_id: str, status: BookingStatus):
    booking_ref = COLLECTION_BOOKINGS.document(booking_id)
    await booking_ref.update({"status": status.value})


# --- API Endpoints ---

@api_router.get("/packages", response_model=List[Package])
async def list_packages():
    """Mengembalikan daftar semua paket fotografi."""
    return await get_all_packages()

@api_router.get("/packages/{package_id}", response_model=Package)
async def get_package(package_id: str):
    """Mengambil detail paket berdasarkan ID."""
    package = await get_package_by_id(package_id)
    if not package:
        raise HTTPException(status_code=404, detail="Paket tidak ditemukan")
    return package

@api_router.post("/bookings", response_model=Booking)
async def create_booking(booking_in: Booking):
    """Membuat booking baru dan sekaligus membuat payment."""
    
    # 1. Pastikan paket ada
    package = await get_package_by_id(booking_in.package_id)
    if not package:
        raise HTTPException(status_code=404, detail="Paket tidak valid")
        
    # 2. Buat objek Booking dengan data lengkap
    new_booking = Booking(
        id=str(uuid.uuid4()),
        package_id=booking_in.package_id,
        package_name=package.name,
        customer_name=booking_in.customer_name,
        phone=booking_in.phone,
        email=booking_in.email,
        address=booking_in.address,
        status=BookingStatus.PENDING,
    )
    await create_new_booking(new_booking)
    
    # 3. Buat objek Payment yang terkait
    new_payment = Payment(
        id=str(uuid.uuid4()),
        booking_id=new_booking.id,
        amount=package.price,
        virtual_account=f"VA-{new_booking.id[:10].upper()}", # VA dummy
        status=PaymentStatus.PENDING,
    )
    await create_new_payment(new_payment)
    
    return new_booking

@api_router.get("/bookings/{booking_id}", response_model=Booking)
async def get_booking(booking_id: str):
    """Mengambil detail booking."""
    booking = await get_booking_by_id(booking_id)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking tidak ditemukan")
    return booking

@api_router.get("/payments/booking/{booking_id}", response_model=Payment)
async def get_payment(booking_id: str):
    """Mengambil detail pembayaran berdasarkan ID booking."""
    payment = await get_payment_by_booking_id(booking_id)
    if not payment:
        raise HTTPException(status_code=404, detail="Pembayaran tidak ditemukan")
    return payment

@api_router.post("/payments/simulate")
async def simulate_payment(payment_sim: PaymentSimulation):
    """Endpoint simulasi untuk mengubah status pembayaran."""
    
    payment = await get_payment_by_id(payment_sim.payment_id) # Mengambil payment berdasarkan ID

    if not payment:
        raise HTTPException(status_code=404, detail="Payment tidak ditemukan")
    
    if payment_sim.success:
        # Update payment status ke COMPLETED
        await update_payment_status(
            payment_sim.payment_id,
            PaymentStatus.COMPLETED,
            paid_at=datetime.now(timezone.utc).isoformat()
        )
        
        # Update booking status ke CONFIRMED
        await update_booking_status(
            payment.booking_id,
            BookingStatus.CONFIRMED
        )
        
        return {"success": True, "message": "Pembayaran berhasil dikonfirmasi"}
    else:
        # Update payment status ke FAILED
        await update_payment_status(
            payment_sim.payment_id,
            PaymentStatus.FAILED
        )
        return {"success": False, "message": "Pembayaran gagal"}

# Include the router in the main app
app.include_router(api_router)

# CORS Middleware (Sama seperti sebelumnya)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(level=logging.INFO)

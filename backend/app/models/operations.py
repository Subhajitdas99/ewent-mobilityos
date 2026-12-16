import enum
import uuid
from datetime import date

from sqlalchemy import Date, Enum, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import BaseModel


class CustomerStatus(enum.StrEnum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    BLOCKED = "blocked"


class VehicleStatus(enum.StrEnum):
    AVAILABLE = "available"
    RENTED = "rented"
    MAINTENANCE = "maintenance"
    OFFLINE = "offline"


class RentalStatus(enum.StrEnum):
    ACTIVE = "active"
    UPCOMING = "upcoming"
    COMPLETED = "completed"
    OVERDUE = "overdue"


class PaymentStatus(enum.StrEnum):
    PAID = "paid"
    PENDING = "pending"
    FAILED = "failed"
    REFUNDED = "refunded"


class RentalPlan(enum.StrEnum):
    HOURLY = "hourly"
    DAILY = "daily"
    WEEKLY = "weekly"
    MONTHLY = "monthly"


class MaintenanceStatus(enum.StrEnum):
    SCHEDULED = "scheduled"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    OVERDUE = "overdue"


class MaintenanceType(enum.StrEnum):
    BATTERY_INSPECTION = "battery_inspection"
    BRAKE_INSPECTION = "brake_inspection"
    TYRE_INSPECTION = "tyre_inspection"
    ELECTRICAL_INSPECTION = "electrical_inspection"
    GENERAL_SERVICING = "general_servicing"
    SAFETY_INSPECTION = "safety_inspection"


class Customer(BaseModel):
    __tablename__ = "customers"
    __table_args__ = (UniqueConstraint("email", name="uq_customers_email"),)

    code: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    phone: Mapped[str] = mapped_column(String(40), nullable=False)
    status: Mapped[CustomerStatus] = mapped_column(
        Enum(
            CustomerStatus,
            native_enum=False,
            length=20,
            values_callable=lambda enum_cls: [member.value for member in enum_cls],
        ),
        nullable=False,
        default=CustomerStatus.ACTIVE,
        server_default=CustomerStatus.ACTIVE.value,
        index=True,
    )
    license_number: Mapped[str] = mapped_column(String(80), nullable=False)
    address: Mapped[str] = mapped_column(String(500), nullable=False)
    joined_date: Mapped[date] = mapped_column(Date, nullable=False)


class Vehicle(BaseModel):
    __tablename__ = "vehicles"
    __table_args__ = (UniqueConstraint("license_plate", name="uq_vehicles_license_plate"),)

    code: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)
    model: Mapped[str] = mapped_column(String(50), nullable=False)
    license_plate: Mapped[str] = mapped_column(
        String(50), unique=True, nullable=False, index=True
    )
    status: Mapped[VehicleStatus] = mapped_column(
        Enum(
            VehicleStatus,
            native_enum=False,
            length=20,
            values_callable=lambda enum_cls: [member.value for member in enum_cls],
        ),
        nullable=False,
        default=VehicleStatus.AVAILABLE,
        server_default=VehicleStatus.AVAILABLE.value,
        index=True,
    )
    hub: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    battery_level: Mapped[int] = mapped_column(Integer, nullable=False, default=100)
    last_inspection: Mapped[date] = mapped_column(Date, nullable=False)
    next_service_date: Mapped[date] = mapped_column(Date, nullable=False)
    total_km: Mapped[int] = mapped_column(Integer, nullable=False, default=0)


class Rental(BaseModel):
    __tablename__ = "rentals"
    __table_args__ = (
        UniqueConstraint("booking_reference", name="uq_rentals_booking_reference"),
    )

    code: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)
    booking_reference: Mapped[str] = mapped_column(
        String(40), unique=True, nullable=False, index=True
    )
    customer_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("customers.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    vehicle_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("vehicles.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    plan: Mapped[RentalPlan] = mapped_column(
        Enum(
            RentalPlan,
            native_enum=False,
            length=20,
            values_callable=lambda enum_cls: [member.value for member in enum_cls],
        ),
        nullable=False,
        default=RentalPlan.WEEKLY,
    )
    status: Mapped[RentalStatus] = mapped_column(
        Enum(
            RentalStatus,
            native_enum=False,
            length=20,
            values_callable=lambda enum_cls: [member.value for member in enum_cls],
        ),
        nullable=False,
        default=RentalStatus.UPCOMING,
        server_default=RentalStatus.UPCOMING.value,
        index=True,
    )
    start_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    end_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    actual_return_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    total_amount: Mapped[int] = mapped_column(Integer, nullable=False)
    payment_status: Mapped[PaymentStatus] = mapped_column(
        Enum(
            PaymentStatus,
            native_enum=False,
            length=20,
            values_callable=lambda enum_cls: [member.value for member in enum_cls],
        ),
        nullable=False,
        default=PaymentStatus.PENDING,
        server_default=PaymentStatus.PENDING.value,
        index=True,
    )
    pickup_location: Mapped[str] = mapped_column(String(120), nullable=False)
    return_location: Mapped[str] = mapped_column(String(120), nullable=False)


class MaintenanceRecord(BaseModel):
    __tablename__ = "maintenance_records"

    code: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)
    vehicle_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("vehicles.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    type: Mapped[MaintenanceType] = mapped_column(
        Enum(
            MaintenanceType,
            native_enum=False,
            length=40,
            values_callable=lambda enum_cls: [member.value for member in enum_cls],
        ),
        nullable=False,
    )
    status: Mapped[MaintenanceStatus] = mapped_column(
        Enum(
            MaintenanceStatus,
            native_enum=False,
            length=20,
            values_callable=lambda enum_cls: [member.value for member in enum_cls],
        ),
        nullable=False,
        default=MaintenanceStatus.SCHEDULED,
        server_default=MaintenanceStatus.SCHEDULED.value,
        index=True,
    )
    scheduled_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    completed_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    cost: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    technician: Mapped[str] = mapped_column(String(120), nullable=False)
    hub: Mapped[str] = mapped_column(String(120), nullable=False, index=True)

from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.operations import (
    Customer,
    MaintenanceRecord,
    MaintenanceStatus,
    Rental,
    RentalPlan,
    RentalStatus,
    Vehicle,
    VehicleStatus,
)
from app.schemas.operations import (
    CustomerResponse,
    MaintenanceResponse,
    RentalResponse,
    VehicleResponse,
)

KOLKATA_TZ = timezone(timedelta(hours=5, minutes=30))

MODEL_WEEKLY_REFERENCE: dict[str, int] = {
    "Maki": 1260,
    "Lightning": 1680,
    "Marium": 1575,
}

HUB_NAMES: tuple[str, ...] = (
    "Salt Lake Sector V",
    "New Town",
    "Rajarhat",
    "Dum Dum",
    "Esplanade",
)

PLAN_PRICE_FACTORS: dict[RentalPlan, float] = {
    RentalPlan.HOURLY: 1 / 56,
    RentalPlan.DAILY: 1 / 7,
    RentalPlan.WEEKLY: 1,
    RentalPlan.MONTHLY: 4,
}

OPEN_RENTAL_STATUSES = (RentalStatus.ACTIVE, RentalStatus.OVERDUE)
OPEN_MAINTENANCE_STATUSES = (
    MaintenanceStatus.OVERDUE,
    MaintenanceStatus.IN_PROGRESS,
    MaintenanceStatus.SCHEDULED,
)
ACTIVE_MAINTENANCE_STATUSES = (
    MaintenanceStatus.OVERDUE,
    MaintenanceStatus.IN_PROGRESS,
)

MAINTENANCE_PRIORITY: dict[MaintenanceStatus, int] = {
    MaintenanceStatus.OVERDUE: 4,
    MaintenanceStatus.IN_PROGRESS: 3,
    MaintenanceStatus.SCHEDULED: 2,
    MaintenanceStatus.COMPLETED: 1,
}


def today_kolkata() -> date:
    return datetime.now(KOLKATA_TZ).date()


def calculate_rental_amount(model: str, plan: RentalPlan) -> int:
    weekly = MODEL_WEEKLY_REFERENCE.get(model, MODEL_WEEKLY_REFERENCE["Maki"])
    return max(1, round(weekly * PLAN_PRICE_FACTORS[plan]))


def date_offset(days: int) -> date:
    return today_kolkata() + timedelta(days=days)


async def next_business_code(
    db: AsyncSession, model: type[Vehicle] | type[Customer] | type[Rental] | type[MaintenanceRecord], prefix: str
) -> str:
    result = await db.execute(select(func.max(model.code)))
    max_code = result.scalar_one_or_none()
    next_number = 1
    if isinstance(max_code, str) and max_code.startswith(f"{prefix}-"):
        try:
            next_number = int(max_code.rsplit("-", 1)[1]) + 1
        except ValueError:
            next_number = 1
    return f"{prefix}-{next_number:04d}"


async def next_booking_reference(db: AsyncSession) -> str:
    result = await db.execute(select(func.max(Rental.booking_reference)))
    max_ref = result.scalar_one_or_none()
    next_number = 1
    prefix = "BKG-DEMO-"
    if isinstance(max_ref, str) and max_ref.startswith(prefix):
        try:
            next_number = int(max_ref.rsplit("-", 1)[1]) + 1
        except ValueError:
            next_number = 1
    return f"{prefix}{next_number:04d}"


async def refresh_overdue_statuses(db: AsyncSession) -> None:
    today = today_kolkata()
    changed = False

    rentals_result = await db.execute(
        select(Rental).where(
            Rental.status == RentalStatus.ACTIVE,
            Rental.end_date < today,
        )
    )
    for rental in rentals_result.scalars().all():
        rental.status = RentalStatus.OVERDUE
        changed = True

    records_result = await db.execute(
        select(MaintenanceRecord).where(
            MaintenanceRecord.status == MaintenanceStatus.SCHEDULED,
            MaintenanceRecord.scheduled_date < today,
        )
    )
    overdue_records = list(records_result.scalars().all())
    if overdue_records:
        vehicle_ids = {record.vehicle_id for record in overdue_records}
        vehicles_result = await db.execute(select(Vehicle).where(Vehicle.id.in_(vehicle_ids)))
        vehicles = {vehicle.id: vehicle for vehicle in vehicles_result.scalars().all()}
        active_rental_vehicle_ids_result = await db.execute(
            select(Rental.vehicle_id).where(
                Rental.vehicle_id.in_(vehicle_ids),
                Rental.status.in_(OPEN_RENTAL_STATUSES),
            )
        )
        rented_vehicle_ids = set(active_rental_vehicle_ids_result.scalars().all())
        for record in overdue_records:
            record.status = MaintenanceStatus.OVERDUE
            vehicle = vehicles.get(record.vehicle_id)
            if (
                vehicle is not None
                and vehicle.id not in rented_vehicle_ids
                and vehicle.status != VehicleStatus.RENTED
            ):
                vehicle.status = VehicleStatus.MAINTENANCE
            changed = True

    if changed:
        await db.flush()


async def rentals_by_vehicle(
    db: AsyncSession, vehicle_ids: list[UUID]
) -> dict[UUID, list[Rental]]:
    if not vehicle_ids:
        return {}
    result = await db.execute(
        select(Rental).where(Rental.vehicle_id.in_(vehicle_ids)).order_by(Rental.start_date.desc())
    )
    mapping: dict[UUID, list[Rental]] = defaultdict(list)
    for rental in result.scalars().all():
        mapping[rental.vehicle_id].append(rental)
    return mapping


async def maintenance_by_vehicle(
    db: AsyncSession, vehicle_ids: list[UUID]
) -> dict[UUID, list[MaintenanceRecord]]:
    if not vehicle_ids:
        return {}
    result = await db.execute(
        select(MaintenanceRecord)
        .where(MaintenanceRecord.vehicle_id.in_(vehicle_ids))
        .order_by(MaintenanceRecord.scheduled_date.desc())
    )
    mapping: dict[UUID, list[MaintenanceRecord]] = defaultdict(list)
    for record in result.scalars().all():
        mapping[record.vehicle_id].append(record)
    return mapping


def build_vehicle_responses(
    vehicles: list[Vehicle],
    rentals: dict[UUID, list[Rental]],
    maintenance: dict[UUID, list[MaintenanceRecord]],
) -> list[VehicleResponse]:
    responses: list[VehicleResponse] = []
    for vehicle in vehicles:
        vehicle_rentals = rentals.get(vehicle.id, [])
        active_rental = next(
            (r for r in vehicle_rentals if r.status in OPEN_RENTAL_STATUSES), None
        )
        if active_rental is not None:
            rental_status = str(active_rental.status.value)
            assigned_rental_id = active_rental.booking_reference
        else:
            upcoming = next((r for r in vehicle_rentals if r.status == RentalStatus.UPCOMING), None)
            rental_status = "upcoming" if upcoming is not None else "none"
            assigned_rental_id = None

        maintenance_status = "none"
        vehicle_maintenance = [
            record
            for record in maintenance.get(vehicle.id, [])
            if record.status in OPEN_MAINTENANCE_STATUSES
        ]
        if vehicle_maintenance:
            highest = max(vehicle_maintenance, key=lambda record: MAINTENANCE_PRIORITY[record.status])
            maintenance_status = str(highest.status.value)

        responses.append(
            VehicleResponse(
                id=vehicle.id,
                code=vehicle.code,
                model=vehicle.model,
                license_plate=vehicle.license_plate,
                status=vehicle.status,
                hub=vehicle.hub,
                battery_level=vehicle.battery_level,
                last_inspection=vehicle.last_inspection,
                next_service_date=vehicle.next_service_date,
                total_km=vehicle.total_km,
                rental_status=rental_status,
                maintenance_status=maintenance_status,
                assigned_rental_id=assigned_rental_id,
                created_at=vehicle.created_at,
                updated_at=vehicle.updated_at,
            )
        )
    return responses


async def vehicle_responses_for_vehicles(
    db: AsyncSession, vehicles: list[Vehicle]
) -> list[VehicleResponse]:
    ids = [vehicle.id for vehicle in vehicles]
    return build_vehicle_responses(
        vehicles,
        await rentals_by_vehicle(db, ids),
        await maintenance_by_vehicle(db, ids),
    )


async def customer_responses(db: AsyncSession, customers: list[Customer]) -> list[CustomerResponse]:
    ids = [customer.id for customer in customers]
    stats: dict[UUID, tuple[int, int, date | None]] = {}
    if ids:
        result = await db.execute(
            select(
                Rental.customer_id,
                func.count(Rental.id),
                func.coalesce(func.sum(Rental.total_amount), 0),
                func.max(Rental.start_date),
            )
            .where(Rental.customer_id.in_(ids))
            .group_by(Rental.customer_id)
        )
        for customer_id, count, total, last_date in result.all():
            stats[customer_id] = (int(count), int(total), last_date)

    responses: list[CustomerResponse] = []
    for customer in customers:
        total_rentals, total_spent, last_rental_date = stats.get(customer.id, (0, 0, None))
        responses.append(
            CustomerResponse(
                id=customer.id,
                code=customer.code,
                name=customer.name,
                email=customer.email,
                phone=customer.phone,
                status=customer.status,
                total_rentals=total_rentals,
                total_spent=total_spent,
                last_rental_date=last_rental_date,
                joined_date=customer.joined_date,
                license_number=customer.license_number,
                address=customer.address,
                created_at=customer.created_at,
                updated_at=customer.updated_at,
            )
        )
    return responses


async def rental_responses(db: AsyncSession, rentals: list[Rental]) -> list[RentalResponse]:
    if not rentals:
        return []
    customer_ids = {rental.customer_id for rental in rentals}
    vehicle_ids = {rental.vehicle_id for rental in rentals}
    customers_result = await db.execute(select(Customer).where(Customer.id.in_(customer_ids)))
    customers = {customer.id: customer for customer in customers_result.scalars().all()}
    vehicles_result = await db.execute(select(Vehicle).where(Vehicle.id.in_(vehicle_ids)))
    vehicles = {vehicle.id: vehicle for vehicle in vehicles_result.scalars().all()}

    responses: list[RentalResponse] = []
    for rental in rentals:
        customer = customers.get(rental.customer_id)
        vehicle = vehicles.get(rental.vehicle_id)
        if customer is None or vehicle is None:
            continue
        responses.append(
            RentalResponse(
                id=rental.id,
                code=rental.code,
                booking_reference=rental.booking_reference,
                customer_id=customer.id,
                customer_name=customer.name,
                customer_email=customer.email,
                vehicle_id=vehicle.id,
                vehicle_code=vehicle.code,
                vehicle_model=vehicle.model,
                plan=rental.plan,
                status=rental.status,
                start_date=rental.start_date,
                end_date=rental.end_date,
                expected_return=rental.end_date,
                actual_return=rental.actual_return_date,
                total_amount=rental.total_amount,
                payment_status=rental.payment_status,
                hub=rental.pickup_location,
                pickup_location=rental.pickup_location,
                return_location=rental.return_location,
                created_at=rental.created_at,
                updated_at=rental.updated_at,
            )
        )
    return responses


async def maintenance_responses(
    db: AsyncSession, records: list[MaintenanceRecord]
) -> list[MaintenanceResponse]:
    if not records:
        return []
    vehicle_ids = {record.vehicle_id for record in records}
    vehicles_result = await db.execute(select(Vehicle).where(Vehicle.id.in_(vehicle_ids)))
    vehicles = {vehicle.id: vehicle for vehicle in vehicles_result.scalars().all()}

    responses: list[MaintenanceResponse] = []
    for record in records:
        vehicle = vehicles.get(record.vehicle_id)
        if vehicle is None:
            continue
        responses.append(
            MaintenanceResponse(
                id=record.id,
                code=record.code,
                vehicle_id=vehicle.id,
                vehicle_code=vehicle.code,
                vehicle_model=vehicle.model,
                type=record.type,
                status=record.status,
                scheduled_date=record.scheduled_date,
                completed_date=record.completed_date,
                cost=record.cost,
                description=record.description,
                technician=record.technician,
                hub=record.hub,
                created_at=record.created_at,
                updated_at=record.updated_at,
            )
        )
    return responses


async def has_active_rental(db: AsyncSession, vehicle_id: UUID) -> bool:
    result = await db.execute(
        select(Rental.id).where(
            Rental.vehicle_id == vehicle_id,
            Rental.status.in_(OPEN_RENTAL_STATUSES),
        )
    )
    return result.scalar_one_or_none() is not None


async def has_dated_rental_overlap(
    db: AsyncSession, vehicle_id: UUID, start_date: date, end_date: date
) -> bool:
    result = await db.execute(
        select(Rental.id).where(
            Rental.vehicle_id == vehicle_id,
            Rental.status.in_((RentalStatus.UPCOMING, *OPEN_RENTAL_STATUSES)),
            Rental.start_date <= end_date,
            Rental.end_date >= start_date,
        )
    )
    return result.scalar_one_or_none() is not None


async def has_open_maintenance(db: AsyncSession, vehicle_id: UUID) -> bool:
    result = await db.execute(
        select(MaintenanceRecord.id).where(
            MaintenanceRecord.vehicle_id == vehicle_id,
            MaintenanceRecord.status.in_(OPEN_MAINTENANCE_STATUSES),
        )
    )
    return result.scalar_one_or_none() is not None


async def sync_vehicle_after_maintenance(db: AsyncSession, vehicle: Vehicle) -> None:
    # OFFLINE vehicles are never automatically changed
    if vehicle.status == VehicleStatus.OFFLINE:
        return
    active_rental = await has_active_rental(db, vehicle.id)
    if active_rental:
        vehicle.status = VehicleStatus.RENTED
        return
    if await has_open_maintenance(db, vehicle.id):
        vehicle.status = VehicleStatus.MAINTENANCE
        return
    # At this point vehicle.status is not OFFLINE (checked above), so safe to set AVAILABLE
    vehicle.status = VehicleStatus.AVAILABLE

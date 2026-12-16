from dataclasses import dataclass
from datetime import date, timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.operations import (
    Customer,
    CustomerStatus,
    MaintenanceRecord,
    MaintenanceStatus,
    MaintenanceType,
    PaymentStatus,
    Rental,
    RentalPlan,
    RentalStatus,
    Vehicle,
    VehicleStatus,
)
from app.services.operations import (
    MODEL_WEEKLY_REFERENCE,
    calculate_rental_amount,
    today_kolkata,
)

MODELS = list(MODEL_WEEKLY_REFERENCE.keys())

HUBS = [
    ("Salt Lake Sector V", "Sector V, Bidhannagar, Kolkata", "SV"),
    ("New Town", "New Town, Kolkata", "NT"),
    ("Rajarhat", "Rajarhat, Kolkata", "RH"),
    ("Dum Dum", "Dum Dum, Kolkata", "DD"),
    ("Esplanade", "Esplanade, Kolkata", "ES"),
]

MAINTENANCE_TYPES = list(MaintenanceType)

MAINTENANCE_LABELS = {
    MaintenanceType.BATTERY_INSPECTION: "Battery inspection",
    MaintenanceType.BRAKE_INSPECTION: "Brake inspection",
    MaintenanceType.TYRE_INSPECTION: "Tyre inspection",
    MaintenanceType.ELECTRICAL_INSPECTION: "Electrical inspection",
    MaintenanceType.GENERAL_SERVICING: "General servicing",
    MaintenanceType.SAFETY_INSPECTION: "Safety inspection",
}

TECHNICIANS = [
    "Rohan Das",
    "Sujoy Ghosh",
    "Amitava Bose",
    "Priyanka Dutta",
    "Sourav Chatterjee",
    "Mitali Roy",
    "Arnab Sen",
    "Debjani Pal",
]

CUSTOMER_FIRST_NAMES = [
    "Aarav",
    "Ananya",
    "Sourav",
    "Priya",
    "Rohit",
    "Moumita",
    "Kaushik",
    "Sneha",
    "Arindam",
    "Payel",
    "Debashis",
    "Rituparna",
    "Sayan",
    "Tanushree",
    "Abhijit",
    "Rupa",
    "Nikhil",
    "Madhumita",
    "Subhajit",
    "Rimi",
    "Partha",
    "Shreya",
    "Gautam",
    "Jhumpa",
    "Rahul",
    "Ipsita",
    "Bikash",
    "Sangita",
    "Anirban",
    "Lopamudra",
    "Sumit",
    "Deepa",
    "Tapan",
    "Sraboni",
    "Manas",
    "Ritika",
    "Pranab",
    "Aparna",
    "Kunal",
    "Tuli",
]

CUSTOMER_LAST_NAMES = [
    "Bose",
    "Chatterjee",
    "Das",
    "Dutta",
    "Ghosh",
    "Mukherjee",
    "Roy",
    "Sen",
    "Saha",
    "Banerjee",
    "Mandal",
    "Basu",
    "Nandi",
    "Pal",
    "Kar",
    "Bhattacharya",
]

ADDRESS_AREAS = [
    "Salt Lake Sector V (synthetic demo address)",
    "New Town (synthetic demo address)",
    "Rajarhat (synthetic demo address)",
    "Dum Dum (synthetic demo address)",
    "Esplanade (synthetic demo address)",
    "Lake Town (synthetic demo address)",
    "Behala (synthetic demo address)",
    "Garia (synthetic demo address)",
]


@dataclass
class RentalSeed:
    vehicle: Vehicle
    plan: RentalPlan
    status: RentalStatus
    start_offset: int
    end_offset: int
    actual_return_offset: int | None
    payment_status: PaymentStatus


def _date_offset(today: date, days: int) -> date:
    return today + timedelta(days=days)


def _plan_for_index(index: int) -> RentalPlan:
    return RentalPlan.WEEKLY if index % 2 == 0 else RentalPlan.MONTHLY


def _duration_for_plan(plan: RentalPlan) -> int:
    return 30 if plan == RentalPlan.MONTHLY else 7


async def seed_demo_operations(db: AsyncSession) -> bool:
    """Seed deterministic synthetic operations data only when tables are empty."""
    existing = 0
    for entity_model in (Vehicle, Customer, Rental, MaintenanceRecord):
        result = await db.execute(select(func.count()).select_from(entity_model))
        existing += int(result.scalar() or 0)
    if existing > 0:
        return False

    today = today_kolkata()

    customers: list[Customer] = []
    for index in range(40):
        first = CUSTOMER_FIRST_NAMES[index % len(CUSTOMER_FIRST_NAMES)]
        last = CUSTOMER_LAST_NAMES[(index * 5) % len(CUSTOMER_LAST_NAMES)]
        if index % 13 == 0:
            customer_status = CustomerStatus.BLOCKED
        elif index % 7 == 0:
            customer_status = CustomerStatus.INACTIVE
        else:
            customer_status = CustomerStatus.ACTIVE
        customers.append(
            Customer(
                code=f"CUS-{index + 1:04d}",
                name=f"{first} {last}",
                email=f"{first.lower()}.{last.lower()}{index + 1}@example.com",
                phone=f"+91 90000 {index + 1:05d}",
                status=customer_status,
                license_number=f"WB-DMO-DL-{index + 1:05d}",
                address=(
                    f"{10 + index} {ADDRESS_AREAS[index % len(ADDRESS_AREAS)]}, Kolkata"
                ),
                joined_date=_date_offset(today, -(180 + ((index * 17) % 500))),
            )
        )

    pattern = [
        VehicleStatus.AVAILABLE,
        VehicleStatus.AVAILABLE,
        VehicleStatus.RENTED,
        VehicleStatus.AVAILABLE,
        VehicleStatus.MAINTENANCE,
        VehicleStatus.AVAILABLE,
        VehicleStatus.RENTED,
        VehicleStatus.AVAILABLE,
        VehicleStatus.AVAILABLE,
        VehicleStatus.OFFLINE,
    ]
    vehicles: list[Vehicle] = []
    for index in range(150):
        vehicle_model = MODELS[index % len(MODELS)]
        hub_name, _, hub_code = HUBS[index % len(HUBS)]
        vehicle_status = pattern[index % len(pattern)]
        inspection_offset = -((index * 11) % 120 + 3)
        if vehicle_status == VehicleStatus.MAINTENANCE:
            battery = 20 + ((index * 7) % 45)
        elif vehicle_status == VehicleStatus.RENTED:
            battery = 45 + ((index * 13) % 50)
        else:
            battery = 55 + ((index * 9) % 45)
        last_inspection = _date_offset(today, inspection_offset)
        vehicles.append(
            Vehicle(
                code=f"VLT-{index + 1:04d}",
                model=vehicle_model,
                license_plate=f"WB-DMO-{hub_code}-{index + 1:04d}",
                status=vehicle_status,
                hub=hub_name,
                battery_level=battery,
                last_inspection=last_inspection,
                next_service_date=last_inspection + timedelta(days=90),
                total_km=1200 + ((index * 137) % 18000),
            )
        )

    db.add_all(customers)
    db.add_all(vehicles)
    await db.flush()

    rented_vehicles = [v for v in vehicles if v.status == VehicleStatus.RENTED]
    available_vehicles = [v for v in vehicles if v.status == VehicleStatus.AVAILABLE]
    rental_seeds: list[RentalSeed] = []

    for index, vehicle in enumerate(rented_vehicles[:24]):
        plan = _plan_for_index(index)
        duration = _duration_for_plan(plan)
        end_offset = 1 + (index % 3) if plan == RentalPlan.WEEKLY else 12 + (index % 9)
        rental_seeds.append(
            RentalSeed(
                vehicle=vehicle,
                plan=plan,
                status=RentalStatus.ACTIVE,
                start_offset=end_offset - duration,
                end_offset=end_offset,
                actual_return_offset=None,
                payment_status=(
                    PaymentStatus.PENDING if index % 5 == 0 else PaymentStatus.PAID
                ),
            )
        )

    for index, vehicle in enumerate(rented_vehicles[24:30]):
        plan = _plan_for_index(index)
        duration = _duration_for_plan(plan)
        end_offset = -(2 + (index % 5))
        rental_seeds.append(
            RentalSeed(
                vehicle=vehicle,
                plan=plan,
                status=RentalStatus.OVERDUE,
                start_offset=end_offset - duration,
                end_offset=end_offset,
                actual_return_offset=None,
                payment_status=(
                    PaymentStatus.PENDING if index % 2 == 0 else PaymentStatus.PAID
                ),
            )
        )

    for index, vehicle in enumerate(available_vehicles[:8]):
        plan = _plan_for_index(index)
        duration = _duration_for_plan(plan)
        start_offset = 1 + (index % 9)
        rental_seeds.append(
            RentalSeed(
                vehicle=vehicle,
                plan=plan,
                status=RentalStatus.UPCOMING,
                start_offset=start_offset,
                end_offset=start_offset + duration,
                actual_return_offset=None,
                payment_status=(
                    PaymentStatus.PAID if index % 4 == 0 else PaymentStatus.PENDING
                ),
            )
        )

    for index in range(60):
        vehicle = vehicles[(index * 3 + 1) % len(vehicles)]
        plan = _plan_for_index(index)
        duration = _duration_for_plan(plan)
        end_offset = -(8 + ((index * 19) % 320))
        start_offset = end_offset - duration
        actual_return_offset = end_offset + (index % 3)
        if index % 17 == 0:
            payment_status = PaymentStatus.REFUNDED
        elif index % 13 == 0:
            payment_status = PaymentStatus.FAILED
        elif index % 11 == 0:
            payment_status = PaymentStatus.PENDING
        else:
            payment_status = PaymentStatus.PAID
        rental_seeds.append(
            RentalSeed(
                vehicle=vehicle,
                plan=plan,
                status=RentalStatus.COMPLETED,
                start_offset=start_offset,
                end_offset=end_offset,
                actual_return_offset=actual_return_offset,
                payment_status=payment_status,
            )
        )

    hub_index_by_name = {name: index for index, (name, _, _) in enumerate(HUBS)}
    rentals: list[Rental] = []
    for index, seed in enumerate(rental_seeds):
        customer = customers[(index * 7) % len(customers)]
        hub_index = hub_index_by_name.get(seed.vehicle.hub, 0)
        return_hub = HUBS[(hub_index + 1) % len(HUBS)][0]
        end_date = _date_offset(today, seed.end_offset)
        rentals.append(
            Rental(
                code=f"RNT-{index + 1:04d}",
                booking_reference=f"BKG-DEMO-{index + 1:04d}",
                customer_id=customer.id,
                vehicle_id=seed.vehicle.id,
                plan=seed.plan,
                status=seed.status,
                start_date=_date_offset(today, seed.start_offset),
                end_date=end_date,
                actual_return_date=(
                    None
                    if seed.actual_return_offset is None
                    else _date_offset(today, seed.actual_return_offset)
                ),
                total_amount=calculate_rental_amount(seed.vehicle.model, seed.plan),
                payment_status=seed.payment_status,
                pickup_location=seed.vehicle.hub,
                return_location=return_hub,
            )
        )

    maintenance_seeds: list[
        tuple[Vehicle, MaintenanceType, MaintenanceStatus, int, int | None]
    ] = []
    maintenance_vehicles = [v for v in vehicles if v.status == VehicleStatus.MAINTENANCE]
    for index, vehicle in enumerate(maintenance_vehicles):
        maintenance_type = MAINTENANCE_TYPES[index % len(MAINTENANCE_TYPES)]
        maintenance_status = (
            MaintenanceStatus.OVERDUE
            if index % 3 == 2
            else MaintenanceStatus.IN_PROGRESS
        )
        scheduled_offset = (
            -(1 + (index % 7))
            if maintenance_status == MaintenanceStatus.OVERDUE
            else -1 + (index % 2)
        )
        maintenance_seeds.append(
            (vehicle, maintenance_type, maintenance_status, scheduled_offset, None)
        )

    for index in range(65):
        vehicle = vehicles[(index * 5 + 2) % len(vehicles)]
        maintenance_type = MAINTENANCE_TYPES[(index + 2) % len(MAINTENANCE_TYPES)]
        if index % 2 == 0:
            completion_offset = -(5 + ((index * 7) % 175))
            maintenance_seeds.append(
                (
                    vehicle,
                    maintenance_type,
                    MaintenanceStatus.COMPLETED,
                    completion_offset - 1,
                    completion_offset,
                )
            )
        else:
            maintenance_seeds.append(
                (
                    vehicle,
                    maintenance_type,
                    MaintenanceStatus.SCHEDULED,
                    1 + ((index * 3) % 30),
                    None,
                )
            )

    maintenance_records: list[MaintenanceRecord] = []
    for index, (
        vehicle,
        maintenance_type,
        maintenance_status,
        scheduled_offset,
        completed_offset,
    ) in enumerate(maintenance_seeds):
        maintenance_records.append(
            MaintenanceRecord(
                code=f"MNT-{index + 1:04d}",
                vehicle_id=vehicle.id,
                type=maintenance_type,
                status=maintenance_status,
                scheduled_date=_date_offset(today, scheduled_offset),
                completed_date=(
                    None
                    if completed_offset is None
                    else _date_offset(today, completed_offset)
                ),
                cost=350 + ((index * 73) % 2000),
                description=(
                    f"{MAINTENANCE_LABELS[maintenance_type]} for {vehicle.model} "
                    f"at {vehicle.hub} (synthetic demo)"
                ),
                technician=TECHNICIANS[index % len(TECHNICIANS)],
                hub=vehicle.hub,
            )
        )

    db.add_all(rentals)
    db.add_all(maintenance_records)
    await db.commit()
    return True

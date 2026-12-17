from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_permission
from app.core.permissions import Permission
from app.db.session import get_db
from app.models.operations import (
    Customer,
    CustomerStatus,
    PaymentStatus,
    Rental,
    RentalPlan,
    RentalStatus,
    Vehicle,
    VehicleStatus,
)
from app.models.user import User
from app.schemas.operations import (
    RentalCreate,
    RentalListResponse,
    RentalResponse,
)
from app.services.operations import (
    calculate_rental_amount,
    has_dated_rental_overlap,
    has_open_maintenance,
    next_booking_reference,
    next_business_code,
    refresh_overdue_statuses,
    rental_responses,
    sync_vehicle_after_maintenance,
    today_kolkata,
)

router = APIRouter(prefix="/rentals", tags=["rentals"])


async def _get_rental_or_404(db: AsyncSession, rental_id: UUID) -> Rental:
    result = await db.execute(select(Rental).where(Rental.id == rental_id))
    rental = result.scalar_one_or_none()
    if rental is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Rental not found")
    return rental


async def _get_vehicle_or_404(db: AsyncSession, vehicle_id: UUID) -> Vehicle:
    result = await db.execute(select(Vehicle).where(Vehicle.id == vehicle_id))
    vehicle = result.scalar_one_or_none()
    if vehicle is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehicle not found")
    return vehicle


async def _get_customer_or_404(db: AsyncSession, customer_id: UUID) -> Customer:
    result = await db.execute(select(Customer).where(Customer.id == customer_id))
    customer = result.scalar_one_or_none()
    if customer is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
    return customer


@router.get("", response_model=RentalListResponse)
async def list_rentals(
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(require_permission(Permission.RENTALS_VIEW))],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=500)] = 100,
    search: Annotated[str | None, Query(max_length=255)] = None,
    status_filter: Annotated[RentalStatus | None, Query(alias="status")] = None,
    plan: Annotated[RentalPlan | None, Query()] = None,
    payment_status: Annotated[PaymentStatus | None, Query()] = None,
    hub: Annotated[str | None, Query(max_length=120)] = None,
    customer_id: Annotated[UUID | None, Query()] = None,
    vehicle_id: Annotated[UUID | None, Query()] = None,
) -> RentalListResponse:
    await refresh_overdue_statuses(db)
    await db.commit()
    query = select(Rental).join(Customer, Rental.customer_id == Customer.id).join(
        Vehicle, Rental.vehicle_id == Vehicle.id
    )
    if search:
        term = f"%{search.strip()}%"
        query = query.where(
            Rental.booking_reference.ilike(term)
            | Rental.code.ilike(term)
            | Customer.name.ilike(term)
            | Customer.email.ilike(term)
            | Vehicle.code.ilike(term)
            | Vehicle.model.ilike(term)
        )
    if status_filter is not None:
        query = query.where(Rental.status == status_filter)
    if plan is not None:
        query = query.where(Rental.plan == plan)
    if payment_status is not None:
        query = query.where(Rental.payment_status == payment_status)
    if hub:
        query = query.where(Rental.pickup_location == hub)
    if customer_id is not None:
        query = query.where(Rental.customer_id == customer_id)
    if vehicle_id is not None:
        query = query.where(Rental.vehicle_id == vehicle_id)

    total_result = await db.execute(select(func.count()).select_from(query.subquery()))
    total = total_result.scalar() or 0
    result = await db.execute(
        query.order_by(Rental.start_date.desc(), Rental.code.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rentals = list(result.scalars().all())
    return RentalListResponse(
        rentals=await rental_responses(db, rentals),
        total=total,
        page=page,
        page_size=page_size,
    )


@router.post("", response_model=RentalResponse, status_code=status.HTTP_201_CREATED)
async def create_rental(
    rental_data: RentalCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(require_permission(Permission.RENTALS_MANAGE))],
) -> RentalResponse:
    if rental_data.end_date < rental_data.start_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Rental end date cannot be before start date",
        )
    customer = await _get_customer_or_404(db, rental_data.customer_id)
    vehicle = await _get_vehicle_or_404(db, rental_data.vehicle_id)
    if customer.status == CustomerStatus.BLOCKED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Blocked customers cannot create rentals",
        )
    if vehicle.status in (VehicleStatus.MAINTENANCE, VehicleStatus.OFFLINE):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Vehicle is not available for booking",
        )
    if await has_dated_rental_overlap(
        db, vehicle.id, rental_data.start_date, rental_data.end_date
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Vehicle already has an overlapping rental",
        )
    pickup = (rental_data.pickup_location or vehicle.hub).strip()
    return_location = (rental_data.return_location or pickup).strip()
    rental = Rental(
        code=await next_business_code(db, Rental, "RNT"),
        booking_reference=await next_booking_reference(db),
        customer_id=customer.id,
        vehicle_id=vehicle.id,
        plan=rental_data.plan,
        status=RentalStatus.UPCOMING,
        start_date=rental_data.start_date,
        end_date=rental_data.end_date,
        total_amount=calculate_rental_amount(vehicle.model, rental_data.plan),
        payment_status=rental_data.payment_status,
        pickup_location=pickup,
        return_location=return_location,
    )
    db.add(rental)
    await db.commit()
    await db.refresh(rental)
    return (await rental_responses(db, [rental]))[0]


@router.get("/{rental_id}", response_model=RentalResponse)
async def get_rental(
    rental_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(require_permission(Permission.RENTALS_VIEW))],
) -> RentalResponse:
    await refresh_overdue_statuses(db)
    await db.commit()
    rental = await _get_rental_or_404(db, rental_id)
    return (await rental_responses(db, [rental]))[0]


@router.post("/{rental_id}/start", response_model=RentalResponse)
async def start_rental(
    rental_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(require_permission(Permission.RENTALS_MANAGE))],
) -> RentalResponse:
    await refresh_overdue_statuses(db)
    rental = await _get_rental_or_404(db, rental_id)
    if rental.status != RentalStatus.UPCOMING:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only upcoming rentals can be started",
        )
    vehicle = await _get_vehicle_or_404(db, rental.vehicle_id)
    if vehicle.status != VehicleStatus.AVAILABLE or await has_open_maintenance(db, vehicle.id):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Vehicle is not available to start this rental",
        )
    active_result = await db.execute(
        select(Rental.id).where(
            Rental.vehicle_id == vehicle.id,
            Rental.id != rental.id,
            Rental.status.in_((RentalStatus.ACTIVE, RentalStatus.OVERDUE)),
        )
    )
    if active_result.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Vehicle already has an active rental",
        )
    rental.status = RentalStatus.ACTIVE
    vehicle.status = VehicleStatus.RENTED
    await db.commit()
    await db.refresh(rental)
    return (await rental_responses(db, [rental]))[0]


@router.post("/{rental_id}/return", response_model=RentalResponse)
async def return_rental(
    rental_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(require_permission(Permission.RENTALS_MANAGE))],
) -> RentalResponse:
    await refresh_overdue_statuses(db)
    rental = await _get_rental_or_404(db, rental_id)
    if rental.status not in (RentalStatus.ACTIVE, RentalStatus.OVERDUE):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only active or overdue rentals can be returned",
        )
    vehicle = await _get_vehicle_or_404(db, rental.vehicle_id)
    rental.status = RentalStatus.COMPLETED
    rental.actual_return_date = today_kolkata()
    await db.flush()
    await sync_vehicle_after_maintenance(db, vehicle)
    await db.commit()
    await db.refresh(rental)
    return (await rental_responses(db, [rental]))[0]

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_permission
from app.core.permissions import Permission
from app.db.session import get_db
from app.models.operations import (
    MaintenanceRecord,
    MaintenanceStatus,
    MaintenanceType,
    Rental,
    RentalStatus,
    Vehicle,
    VehicleStatus,
)
from app.models.user import User
from app.schemas.operations import (
    MaintenanceCreate,
    MaintenanceListResponse,
    MaintenanceResponse,
)
from app.services.operations import (
    OPEN_MAINTENANCE_STATUSES,
    maintenance_responses,
    next_business_code,
    refresh_overdue_statuses,
    sync_vehicle_after_maintenance,
    today_kolkata,
)

router = APIRouter(prefix="/maintenance", tags=["maintenance"])


async def _get_record_or_404(db: AsyncSession, record_id: UUID) -> MaintenanceRecord:
    result = await db.execute(
        select(MaintenanceRecord).where(MaintenanceRecord.id == record_id)
    )
    record = result.scalar_one_or_none()
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Maintenance record not found"
        )
    return record


async def _get_vehicle_or_404(db: AsyncSession, vehicle_id: UUID) -> Vehicle:
    result = await db.execute(select(Vehicle).where(Vehicle.id == vehicle_id))
    vehicle = result.scalar_one_or_none()
    if vehicle is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehicle not found")
    return vehicle


@router.get("", response_model=MaintenanceListResponse)
async def list_maintenance(
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(require_permission(Permission.MAINTENANCE_VIEW))],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=500)] = 100,
    search: Annotated[str | None, Query(max_length=255)] = None,
    status_filter: Annotated[MaintenanceStatus | None, Query(alias="status")] = None,
    type_filter: Annotated[MaintenanceType | None, Query(alias="type")] = None,
    hub: Annotated[str | None, Query(max_length=120)] = None,
    vehicle_id: Annotated[UUID | None, Query()] = None,
) -> MaintenanceListResponse:
    await refresh_overdue_statuses(db)
    await db.commit()
    query = select(MaintenanceRecord).join(
        Vehicle, MaintenanceRecord.vehicle_id == Vehicle.id
    )
    if search:
        term = f"%{search.strip()}%"
        query = query.where(
            MaintenanceRecord.code.ilike(term)
            | MaintenanceRecord.description.ilike(term)
            | Vehicle.code.ilike(term)
            | Vehicle.model.ilike(term)
        )
    if status_filter is not None:
        query = query.where(MaintenanceRecord.status == status_filter)
    if type_filter is not None:
        query = query.where(MaintenanceRecord.type == type_filter)
    if hub:
        query = query.where(MaintenanceRecord.hub == hub)
    if vehicle_id is not None:
        query = query.where(MaintenanceRecord.vehicle_id == vehicle_id)

    total_result = await db.execute(select(func.count()).select_from(query.subquery()))
    total = total_result.scalar() or 0
    result = await db.execute(
        query.order_by(MaintenanceRecord.scheduled_date.desc(), MaintenanceRecord.code.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    records = list(result.scalars().all())
    return MaintenanceListResponse(
        maintenance=await maintenance_responses(db, records),
        total=total,
        page=page,
        page_size=page_size,
    )


@router.post("", response_model=MaintenanceResponse, status_code=status.HTTP_201_CREATED)
async def create_maintenance(
    record_data: MaintenanceCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(require_permission(Permission.MAINTENANCE_MANAGE))],
) -> MaintenanceResponse:
    if record_data.scheduled_date < today_kolkata():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Scheduled date cannot be in the past",
        )
    vehicle = await _get_vehicle_or_404(db, record_data.vehicle_id)
    active_rental = await db.execute(
        select(Rental.id).where(
            Rental.vehicle_id == vehicle.id,
            Rental.status.in_((RentalStatus.ACTIVE, RentalStatus.OVERDUE)),
        )
    )
    if active_rental.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Vehicle currently has an active rental",
        )
    existing_open_maintenance = await db.execute(
        select(MaintenanceRecord.id).where(
            MaintenanceRecord.vehicle_id == vehicle.id,
            MaintenanceRecord.status.in_(OPEN_MAINTENANCE_STATUSES),
        )
    )
    if existing_open_maintenance.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Vehicle already has an open maintenance record",
        )
    record = MaintenanceRecord(
        code=await next_business_code(db, MaintenanceRecord, "MNT"),
        vehicle_id=vehicle.id,
        type=record_data.type,
        status=MaintenanceStatus.SCHEDULED,
        scheduled_date=record_data.scheduled_date,
        cost=record_data.cost,
        description=record_data.description.strip(),
        technician=record_data.technician.strip(),
        hub=vehicle.hub,
    )
    db.add(record)
    await db.flush()
    await sync_vehicle_after_maintenance(db, vehicle)
    await db.commit()
    await db.refresh(record)
    return (await maintenance_responses(db, [record]))[0]


@router.get("/{record_id}", response_model=MaintenanceResponse)
async def get_maintenance(
    record_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(require_permission(Permission.MAINTENANCE_VIEW))],
) -> MaintenanceResponse:
    await refresh_overdue_statuses(db)
    await db.commit()
    record = await _get_record_or_404(db, record_id)
    return (await maintenance_responses(db, [record]))[0]


@router.post("/{record_id}/start", response_model=MaintenanceResponse)
async def start_maintenance(
    record_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(require_permission(Permission.MAINTENANCE_MANAGE))],
) -> MaintenanceResponse:
    await refresh_overdue_statuses(db)
    record = await _get_record_or_404(db, record_id)
    if record.status not in (MaintenanceStatus.SCHEDULED, MaintenanceStatus.OVERDUE):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only scheduled or overdue maintenance can be started",
        )
    vehicle = await _get_vehicle_or_404(db, record.vehicle_id)
    active_rental = await db.execute(
        select(Rental.id).where(
            Rental.vehicle_id == vehicle.id,
            Rental.status.in_((RentalStatus.ACTIVE, RentalStatus.OVERDUE)),
        )
    )
    if active_rental.scalar_one_or_none() is not None or vehicle.status == VehicleStatus.RENTED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Vehicle currently has an active rental",
        )
    other_open = await db.execute(
        select(MaintenanceRecord.id).where(
            MaintenanceRecord.vehicle_id == vehicle.id,
            MaintenanceRecord.id != record.id,
            MaintenanceRecord.status.in_(OPEN_MAINTENANCE_STATUSES),
        )
    )
    if other_open.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Vehicle already has an open maintenance record",
        )
    record.status = MaintenanceStatus.IN_PROGRESS
    if vehicle.status != VehicleStatus.OFFLINE:
        vehicle.status = VehicleStatus.MAINTENANCE
    await db.flush()
    await sync_vehicle_after_maintenance(db, vehicle)
    await db.commit()
    await db.refresh(record)
    return (await maintenance_responses(db, [record]))[0]


@router.post("/{record_id}/complete", response_model=MaintenanceResponse)
async def complete_maintenance(
    record_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(require_permission(Permission.MAINTENANCE_MANAGE))],
) -> MaintenanceResponse:
    await refresh_overdue_statuses(db)
    record = await _get_record_or_404(db, record_id)
    if record.status not in (MaintenanceStatus.IN_PROGRESS, MaintenanceStatus.OVERDUE):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only in-progress or overdue maintenance can be completed",
        )
    vehicle = await _get_vehicle_or_404(db, record.vehicle_id)
    record.status = MaintenanceStatus.COMPLETED
    record.completed_date = today_kolkata()
    vehicle.last_inspection = today_kolkata()
    await db.flush()
    await sync_vehicle_after_maintenance(db, vehicle)
    await db.commit()
    await db.refresh(record)
    return (await maintenance_responses(db, [record]))[0]

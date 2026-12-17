from datetime import timedelta
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_permission
from app.core.permissions import Permission
from app.db.session import get_db
from app.models.operations import Vehicle, VehicleStatus
from app.models.user import User
from app.schemas.operations import (
    VehicleCreate,
    VehicleListResponse,
    VehicleResponse,
    VehicleUpdate,
)
from app.services.operations import (
    has_active_rental,
    has_open_maintenance,
    next_business_code,
    refresh_overdue_statuses,
    vehicle_responses_for_vehicles,
)

router = APIRouter(prefix="/vehicles", tags=["vehicles"])


async def _get_vehicle_or_404(db: AsyncSession, vehicle_id: UUID) -> Vehicle:
    result = await db.execute(select(Vehicle).where(Vehicle.id == vehicle_id))
    vehicle = result.scalar_one_or_none()
    if vehicle is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehicle not found")
    return vehicle


@router.get("", response_model=VehicleListResponse)
async def list_vehicles(
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(require_permission(Permission.FLEET_VIEW))],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=500)] = 100,
    search: Annotated[str | None, Query(max_length=255)] = None,
    status_filter: Annotated[VehicleStatus | None, Query(alias="status")] = None,
    model: Annotated[str | None, Query(max_length=50)] = None,
    hub: Annotated[str | None, Query(max_length=120)] = None,
) -> VehicleListResponse:
    await refresh_overdue_statuses(db)
    await db.commit()
    query = select(Vehicle)
    if search:
        term = f"%{search.strip()}%"
        query = query.where(
            Vehicle.code.ilike(term)
            | Vehicle.model.ilike(term)
            | Vehicle.license_plate.ilike(term)
        )
    if status_filter is not None:
        query = query.where(Vehicle.status == status_filter)
    if model:
        query = query.where(Vehicle.model == model)
    if hub:
        query = query.where(Vehicle.hub == hub)

    total_result = await db.execute(select(func.count()).select_from(query.subquery()))
    total = total_result.scalar() or 0
    result = await db.execute(
        query.order_by(Vehicle.code.asc()).offset((page - 1) * page_size).limit(page_size)
    )
    vehicles = list(result.scalars().all())
    return VehicleListResponse(
        vehicles=await vehicle_responses_for_vehicles(db, vehicles),
        total=total,
        page=page,
        page_size=page_size,
    )


@router.post("", response_model=VehicleResponse, status_code=status.HTTP_201_CREATED)
async def create_vehicle(
    vehicle_data: VehicleCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(require_permission(Permission.FLEET_MANAGE))],
) -> VehicleResponse:
    if vehicle_data.status in (VehicleStatus.RENTED, VehicleStatus.MAINTENANCE):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Rented and maintenance statuses are managed by workflow actions",
        )
    plate = vehicle_data.license_plate.strip().upper()
    existing = await db.execute(
        select(Vehicle).where(func.lower(Vehicle.license_plate) == plate.lower())
    )
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="License plate already exists"
        )
    vehicle = Vehicle(
        code=await next_business_code(db, Vehicle, "VLT"),
        model=vehicle_data.model.strip(),
        license_plate=plate,
        status=vehicle_data.status,
        hub=vehicle_data.hub.strip(),
        battery_level=vehicle_data.battery_level,
        last_inspection=vehicle_data.last_inspection,
        next_service_date=vehicle_data.last_inspection + timedelta(days=90),
        total_km=vehicle_data.total_km,
    )
    db.add(vehicle)
    await db.commit()
    await db.refresh(vehicle)
    return (await vehicle_responses_for_vehicles(db, [vehicle]))[0]


@router.get("/{vehicle_id}", response_model=VehicleResponse)
async def get_vehicle(
    vehicle_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(require_permission(Permission.FLEET_VIEW))],
) -> VehicleResponse:
    await refresh_overdue_statuses(db)
    await db.commit()
    vehicle = await _get_vehicle_or_404(db, vehicle_id)
    return (await vehicle_responses_for_vehicles(db, [vehicle]))[0]


@router.patch("/{vehicle_id}", response_model=VehicleResponse)
async def update_vehicle(
    vehicle_id: UUID,
    vehicle_data: VehicleUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(require_permission(Permission.FLEET_MANAGE))],
) -> VehicleResponse:
    await refresh_overdue_statuses(db)
    vehicle = await _get_vehicle_or_404(db, vehicle_id)

    if vehicle_data.license_plate is not None:
        plate = vehicle_data.license_plate.strip().upper()
        duplicate = await db.execute(
            select(Vehicle).where(
                func.lower(Vehicle.license_plate) == plate.lower(), Vehicle.id != vehicle.id
            )
        )
        if duplicate.scalar_one_or_none() is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT, detail="License plate already exists"
            )
        vehicle.license_plate = plate

    if vehicle_data.status is not None and vehicle_data.status != vehicle.status:
        active_rental = await has_active_rental(db, vehicle.id)
        open_maintenance = await has_open_maintenance(db, vehicle.id)
        if active_rental:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Cannot change vehicle status while an active rental exists",
            )
        if open_maintenance:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Cannot change vehicle status while maintenance is in progress",
            )
        if vehicle_data.status in (VehicleStatus.RENTED, VehicleStatus.MAINTENANCE):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Use rental or maintenance actions to set this status",
            )
        vehicle.status = vehicle_data.status

    if vehicle_data.model is not None:
        vehicle.model = vehicle_data.model.strip()
    if vehicle_data.hub is not None:
        vehicle.hub = vehicle_data.hub.strip()
    if vehicle_data.battery_level is not None:
        vehicle.battery_level = vehicle_data.battery_level
    if vehicle_data.last_inspection is not None:
        vehicle.last_inspection = vehicle_data.last_inspection
        if vehicle_data.next_service_date is None:
            vehicle.next_service_date = vehicle_data.last_inspection + timedelta(days=90)
    if vehicle_data.next_service_date is not None:
        if vehicle_data.next_service_date < vehicle.last_inspection:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Next service date cannot be before last inspection",
            )
        vehicle.next_service_date = vehicle_data.next_service_date
    if vehicle_data.total_km is not None:
        vehicle.total_km = vehicle_data.total_km

    await db.commit()
    await db.refresh(vehicle)
    return (await vehicle_responses_for_vehicles(db, [vehicle]))[0]

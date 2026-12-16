from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_permission
from app.core.permissions import Permission
from app.db.session import get_db
from app.models.operations import Customer, CustomerStatus
from app.models.user import User
from app.schemas.operations import (
    CustomerCreate,
    CustomerListResponse,
    CustomerResponse,
    CustomerUpdate,
)
from app.services.operations import (
    customer_responses,
    next_business_code,
    today_kolkata,
)

router = APIRouter(prefix="/customers", tags=["customers"])


async def _get_customer_or_404(db: AsyncSession, customer_id: UUID) -> Customer:
    result = await db.execute(select(Customer).where(Customer.id == customer_id))
    customer = result.scalar_one_or_none()
    if customer is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
    return customer


@router.get("", response_model=CustomerListResponse)
async def list_customers(
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(require_permission(Permission.CUSTOMERS_VIEW))],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=500)] = 100,
    search: Annotated[str | None, Query(max_length=255)] = None,
    status_filter: Annotated[CustomerStatus | None, Query(alias="status")] = None,
) -> CustomerListResponse:
    query = select(Customer)
    if search:
        term = f"%{search.strip()}%"
        query = query.where(
            Customer.code.ilike(term)
            | Customer.name.ilike(term)
            | Customer.email.ilike(term)
            | Customer.phone.ilike(term)
        )
    if status_filter is not None:
        query = query.where(Customer.status == status_filter)
    total_result = await db.execute(select(func.count()).select_from(query.subquery()))
    total = total_result.scalar() or 0
    result = await db.execute(
        query.order_by(Customer.code.asc()).offset((page - 1) * page_size).limit(page_size)
    )
    customers = list(result.scalars().all())
    return CustomerListResponse(
        customers=await customer_responses(db, customers),
        total=total,
        page=page,
        page_size=page_size,
    )


@router.post("", response_model=CustomerResponse, status_code=status.HTTP_201_CREATED)
async def create_customer(
    customer_data: CustomerCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(require_permission(Permission.CUSTOMERS_MANAGE))],
) -> CustomerResponse:
    email = str(customer_data.email).lower()
    existing = await db.execute(select(Customer).where(func.lower(Customer.email) == email))
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Customer email already exists"
        )
    customer = Customer(
        code=await next_business_code(db, Customer, "CUS"),
        name=customer_data.name.strip(),
        email=email,
        phone=customer_data.phone.strip(),
        status=customer_data.status,
        license_number=customer_data.license_number.strip(),
        address=customer_data.address.strip(),
        joined_date=customer_data.joined_date or today_kolkata(),
    )
    db.add(customer)
    await db.commit()
    await db.refresh(customer)
    return (await customer_responses(db, [customer]))[0]


@router.get("/{customer_id}", response_model=CustomerResponse)
async def get_customer(
    customer_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(require_permission(Permission.CUSTOMERS_VIEW))],
) -> CustomerResponse:
    customer = await _get_customer_or_404(db, customer_id)
    return (await customer_responses(db, [customer]))[0]


@router.patch("/{customer_id}", response_model=CustomerResponse)
async def update_customer(
    customer_id: UUID,
    customer_data: CustomerUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(require_permission(Permission.CUSTOMERS_MANAGE))],
) -> CustomerResponse:
    customer = await _get_customer_or_404(db, customer_id)
    if customer_data.email is not None:
        email = str(customer_data.email).lower()
        duplicate = await db.execute(
            select(Customer).where(
                func.lower(Customer.email) == email, Customer.id != customer.id
            )
        )
        if duplicate.scalar_one_or_none() is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT, detail="Customer email already exists"
            )
        customer.email = email
    if customer_data.name is not None:
        customer.name = customer_data.name.strip()
    if customer_data.phone is not None:
        customer.phone = customer_data.phone.strip()
    if customer_data.status is not None:
        customer.status = customer_data.status
    if customer_data.license_number is not None:
        customer.license_number = customer_data.license_number.strip()
    if customer_data.address is not None:
        customer.address = customer_data.address.strip()
    await db.commit()
    await db.refresh(customer)
    return (await customer_responses(db, [customer]))[0]

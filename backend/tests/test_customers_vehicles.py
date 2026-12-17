"""Backend customer and vehicle detail endpoint RBAC tests."""

from typing import Any
from uuid import uuid4

import pytest
from httpx import AsyncClient

from app.models.user import User, UserRole
from tests.conftest import UserFactory
from tests.helpers import auth_headers, login_and_get_token

pytestmark = pytest.mark.asyncio


@pytest.fixture
async def admin_user(user_factory: UserFactory) -> User:
    user = await user_factory(email="custveh-admin@test.com", role=UserRole.ADMIN)
    return user


@pytest.fixture
async def ops_user(user_factory: UserFactory) -> User:
    user = await user_factory(email="custveh-ops@test.com", role=UserRole.OPERATIONS_STAFF)
    return user


@pytest.fixture
async def fleet_user(user_factory: UserFactory) -> User:
    user = await user_factory(email="custveh-fleet@test.com", role=UserRole.FLEET_MANAGER)
    return user


@pytest.fixture
async def maintenance_user(user_factory: UserFactory) -> User:
    user = await user_factory(email="custveh-maint@test.com", role=UserRole.MAINTENANCE_STAFF)
    return user


@pytest.fixture
async def viewer_user(user_factory: UserFactory) -> User:
    user = await user_factory(email="custveh-viewer@test.com", role=UserRole.VIEWER)
    return user


@pytest.fixture
async def admin_token(client: AsyncClient, admin_user: User) -> str:
    return await login_and_get_token(client, admin_user.email)


@pytest.fixture
async def ops_token(client: AsyncClient, ops_user: User) -> str:
    return await login_and_get_token(client, ops_user.email)


@pytest.fixture
async def fleet_token(client: AsyncClient, fleet_user: User) -> str:
    return await login_and_get_token(client, fleet_user.email)


@pytest.fixture
async def maintenance_token(client: AsyncClient, maintenance_user: User) -> str:
    return await login_and_get_token(client, maintenance_user.email)


@pytest.fixture
async def viewer_token(client: AsyncClient, viewer_user: User) -> str:
    return await login_and_get_token(client, viewer_user.email)


@pytest.fixture
async def available_vehicle(client: AsyncClient, admin_token: str) -> dict[str, Any]:
    """Create an available vehicle via API."""
    from datetime import date, timedelta
    payload = {
        "model": "Maki",
        "license_plate": f"WB-DMO-SV-{uuid4().hex[:4].upper()}",
        "status": "available",
        "hub": "Salt Lake Sector V",
        "battery_level": 85,
        "last_inspection": str(date.today() - timedelta(days=10)),
        "total_km": 5000,
    }
    response = await client.post(
        "/api/v1/vehicles", json=payload, headers=auth_headers(admin_token)
    )
    assert response.status_code == 201
    return response.json()


@pytest.fixture
async def active_customer(client: AsyncClient, admin_token: str) -> dict[str, Any]:
    """Create an active customer via API."""
    from datetime import date
    payload = {
        "name": "Active Customer",
        "email": "active-customer-cv@test.com",
        "phone": "+91 90000 00001",
        "status": "active",
        "license_number": "WB-DMO-DL-00001",
        "address": "Test Address, Kolkata",
        "joined_date": str(date.today()),
    }
    response = await client.post(
        "/api/v1/customers", json=payload, headers=auth_headers(admin_token)
    )
    assert response.status_code == 201
    return response.json()


# ============================================================================
# Customer Detail Endpoint RBAC Tests
# GET /api/v1/customers/{id} requires CUSTOMERS_VIEW
# Permissions: admin, operations_staff, viewer
# ============================================================================

@pytest.mark.parametrize("role", [UserRole.ADMIN, UserRole.OPERATIONS_STAFF, UserRole.VIEWER])
async def test_customer_detail_allowed_roles(
    client: AsyncClient,
    role: UserRole,
    user_factory: UserFactory,
    admin_token: str,
    active_customer: dict[str, Any],
) -> None:
    """Test that roles with CUSTOMERS_VIEW can access customer detail."""
    user = await user_factory(email=f"cust-detail-{role.value}@test.com", role=role)
    token = await login_and_get_token(client, user.email)

    response = await client.get(
        f"/api/v1/customers/{active_customer['id']}", headers=auth_headers(token)
    )
    assert response.status_code == 200
    body = response.json()
    assert body["id"] == active_customer["id"]
    assert body["email"] == active_customer["email"]


@pytest.mark.parametrize("role", [UserRole.FLEET_MANAGER, UserRole.MAINTENANCE_STAFF])
async def test_customer_detail_forbidden_roles(
    client: AsyncClient,
    role: UserRole,
    user_factory: UserFactory,
    admin_token: str,
    active_customer: dict[str, Any],
) -> None:
    """Test that roles without CUSTOMERS_VIEW get 403 on customer detail."""
    user = await user_factory(email=f"cust-detail-{role.value}@test.com", role=role)
    token = await login_and_get_token(client, user.email)

    response = await client.get(
        f"/api/v1/customers/{active_customer['id']}", headers=auth_headers(token)
    )
    assert response.status_code == 403
    assert "insufficient permissions" in response.json()["detail"].lower()


async def test_customer_detail_unauthenticated(client: AsyncClient, active_customer: dict[str, Any]) -> None:
    """Test that unauthenticated requests get 401."""
    response = await client.get(f"/api/v1/customers/{active_customer['id']}")
    assert response.status_code == 401


async def test_customer_detail_not_found(client: AsyncClient, admin_token: str) -> None:
    """Test that non-existent customer returns 404."""
    fake_id = str(uuid4())
    response = await client.get(
        f"/api/v1/customers/{fake_id}", headers=auth_headers(admin_token)
    )
    assert response.status_code == 404


# ============================================================================
# Vehicle Detail Endpoint RBAC Tests
# GET /api/v1/vehicles/{id} requires FLEET_VIEW
# Permissions: all 5 roles (admin, fleet_manager, operations_staff, maintenance_staff, viewer)
# ============================================================================

@pytest.mark.parametrize("role", [UserRole.ADMIN, UserRole.FLEET_MANAGER, UserRole.OPERATIONS_STAFF, UserRole.MAINTENANCE_STAFF, UserRole.VIEWER])
async def test_vehicle_detail_all_roles_allowed(
    client: AsyncClient,
    role: UserRole,
    user_factory: UserFactory,
    admin_token: str,
    available_vehicle: dict[str, Any],
) -> None:
    """Test that all roles with FLEET_VIEW can access vehicle detail."""
    user = await user_factory(email=f"veh-detail-{role.value}@test.com", role=role)
    token = await login_and_get_token(client, user.email)

    response = await client.get(
        f"/api/v1/vehicles/{available_vehicle['id']}", headers=auth_headers(token)
    )
    assert response.status_code == 200
    body = response.json()
    assert body["id"] == available_vehicle["id"]
    assert body["code"] == available_vehicle["code"]


async def test_vehicle_detail_unauthenticated(client: AsyncClient, available_vehicle: dict[str, Any]) -> None:
    """Test that unauthenticated requests get 401."""
    response = await client.get(f"/api/v1/vehicles/{available_vehicle['id']}")
    assert response.status_code == 401


async def test_vehicle_detail_not_found(client: AsyncClient, admin_token: str) -> None:
    """Test that non-existent vehicle returns 404."""
    fake_id = str(uuid4())
    response = await client.get(
        f"/api/v1/vehicles/{fake_id}", headers=auth_headers(admin_token)
    )
    assert response.status_code == 404

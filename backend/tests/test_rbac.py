import pytest
from httpx import AsyncClient

from app.core.permissions import Permission, role_has_permission
from app.models.user import UserRole
from tests.conftest import UserFactory
from tests.helpers import auth_headers, login_and_get_token


def test_permission_matrix() -> None:
    assert role_has_permission(UserRole.ADMIN, Permission.USERS_LIST)
    assert role_has_permission(UserRole.ADMIN, Permission.FLEET_MANAGE)
    assert role_has_permission(UserRole.ADMIN, Permission.SETTINGS_MANAGE)

    assert role_has_permission(UserRole.FLEET_MANAGER, Permission.FLEET_MANAGE)
    assert role_has_permission(UserRole.FLEET_MANAGER, Permission.RENTALS_VIEW)
    assert not role_has_permission(UserRole.FLEET_MANAGER, Permission.USERS_LIST)

    assert role_has_permission(
        UserRole.OPERATIONS_STAFF, Permission.RENTALS_MANAGE
    )
    assert role_has_permission(
        UserRole.OPERATIONS_STAFF, Permission.CUSTOMERS_MANAGE
    )
    assert not role_has_permission(
        UserRole.OPERATIONS_STAFF, Permission.MAINTENANCE_MANAGE
    )

    assert role_has_permission(
        UserRole.MAINTENANCE_STAFF, Permission.MAINTENANCE_MANAGE
    )
    assert not role_has_permission(
        UserRole.MAINTENANCE_STAFF, Permission.RENTALS_MANAGE
    )

    assert role_has_permission(UserRole.VIEWER, Permission.FLEET_VIEW)
    assert not role_has_permission(UserRole.VIEWER, Permission.FLEET_MANAGE)
    assert not role_has_permission(UserRole.VIEWER, Permission.USERS_LIST)


async def test_admin_can_list_users(
    client: AsyncClient, user_factory: UserFactory
) -> None:
    admin = await user_factory(email="rbac-admin@test.com", role=UserRole.ADMIN)
    token = await login_and_get_token(client, admin.email)

    response = await client.get("/api/v1/users", headers=auth_headers(token))

    assert response.status_code == 200
    assert response.json()["total"] >= 1


@pytest.mark.parametrize(
    "role",
    [
        UserRole.FLEET_MANAGER,
        UserRole.OPERATIONS_STAFF,
        UserRole.MAINTENANCE_STAFF,
        UserRole.VIEWER,
    ],
)
async def test_non_admin_cannot_list_users(
    client: AsyncClient, user_factory: UserFactory, role: UserRole
) -> None:
    user = await user_factory(email=f"{role.value}@test.com", role=role)
    token = await login_and_get_token(client, user.email)

    response = await client.get("/api/v1/users", headers=auth_headers(token))

    assert response.status_code == 403
    assert "insufficient permissions" in response.json()["detail"].lower()


@pytest.mark.parametrize(
    "role",
    [
        UserRole.FLEET_MANAGER,
        UserRole.OPERATIONS_STAFF,
        UserRole.MAINTENANCE_STAFF,
        UserRole.VIEWER,
    ],
)
async def test_non_admin_cannot_create_users(
    client: AsyncClient, user_factory: UserFactory, role: UserRole
) -> None:
    user = await user_factory(email=f"create-{role.value}@test.com", role=role)
    token = await login_and_get_token(client, user.email)

    response = await client.post(
        "/api/v1/users",
        json={
            "email": f"new-{role.value}@test.com",
            "full_name": "New User",
            "password": "password123",
            "role": "viewer",
            "is_active": True,
        },
        headers=auth_headers(token),
    )

    assert response.status_code == 403


async def test_unauthenticated_user_gets_401(client: AsyncClient) -> None:
    response = await client.get("/api/v1/users")
    assert response.status_code == 401


async def test_deactivated_user_loses_access(
    client: AsyncClient, user_factory: UserFactory
) -> None:
    admin = await user_factory(email="deact-admin@test.com", role=UserRole.ADMIN)
    target = await user_factory(
        email="deact-target@test.com", role=UserRole.VIEWER
    )
    target_token = await login_and_get_token(client, target.email)
    admin_token = await login_and_get_token(client, admin.email)

    deactivate = await client.patch(
        f"/api/v1/users/{target.id}/status",
        json={"is_active": False},
        headers=auth_headers(admin_token),
    )
    assert deactivate.status_code == 200

    response = await client.get(
        "/api/v1/auth/me", headers=auth_headers(target_token)
    )
    assert response.status_code == 403

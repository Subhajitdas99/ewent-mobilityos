from httpx import AsyncClient

from app.models.user import UserRole
from tests.conftest import UserFactory
from tests.helpers import auth_headers, login_and_get_token


async def test_admin_can_create_and_update_user(
    client: AsyncClient, user_factory: UserFactory
) -> None:
    admin = await user_factory(email="users-admin@test.com", role=UserRole.ADMIN)
    token = await login_and_get_token(client, admin.email)

    created = await client.post(
        "/api/v1/users",
        json={
            "email": "created@test.com",
            "full_name": "Created User",
            "password": "password123",
            "role": "viewer",
            "is_active": True,
        },
        headers=auth_headers(token),
    )
    assert created.status_code == 201
    body = created.json()
    assert body["email"] == "created@test.com"
    assert body["role"] == "viewer"
    assert "password_hash" not in body

    user_id = body["id"]
    updated = await client.patch(
        f"/api/v1/users/{user_id}",
        json={"full_name": "Renamed User", "role": "fleet_manager"},
        headers=auth_headers(token),
    )
    assert updated.status_code == 200
    assert updated.json()["full_name"] == "Renamed User"
    assert updated.json()["role"] == "fleet_manager"


async def test_admin_can_change_status_with_json_body(
    client: AsyncClient, user_factory: UserFactory
) -> None:
    admin = await user_factory(email="status-admin@test.com", role=UserRole.ADMIN)
    target = await user_factory(email="status-target@test.com")
    token = await login_and_get_token(client, admin.email)

    response = await client.patch(
        f"/api/v1/users/{target.id}/status",
        json={"is_active": False},
        headers=auth_headers(token),
    )

    assert response.status_code == 200
    assert response.json()["is_active"] is False


async def test_admin_cannot_deactivate_self(
    client: AsyncClient, user_factory: UserFactory
) -> None:
    admin = await user_factory(email="self-admin@test.com", role=UserRole.ADMIN)
    token = await login_and_get_token(client, admin.email)

    response = await client.patch(
        f"/api/v1/users/{admin.id}/status",
        json={"is_active": False},
        headers=auth_headers(token),
    )

    assert response.status_code == 400
    assert "cannot deactivate your own account" in response.json()["detail"].lower()


async def test_user_creation_validates_input(
    client: AsyncClient, user_factory: UserFactory
) -> None:
    admin = await user_factory(email="validate-admin@test.com", role=UserRole.ADMIN)
    token = await login_and_get_token(client, admin.email)

    short_password = await client.post(
        "/api/v1/users",
        json={
            "email": "short@test.com",
            "full_name": "Short Password",
            "password": "short",
            "role": "viewer",
            "is_active": True,
        },
        headers=auth_headers(token),
    )
    assert short_password.status_code == 422

    bad_email = await client.post(
        "/api/v1/users",
        json={
            "email": "not-an-email",
            "full_name": "Bad Email",
            "password": "password123",
            "role": "viewer",
            "is_active": True,
        },
        headers=auth_headers(token),
    )
    assert bad_email.status_code == 422

    bad_role = await client.post(
        "/api/v1/users",
        json={
            "email": "badrole@test.com",
            "full_name": "Bad Role",
            "password": "password123",
            "role": "superuser",
            "is_active": True,
        },
        headers=auth_headers(token),
    )
    assert bad_role.status_code == 422


async def test_admin_can_search_and_filter_users(
    client: AsyncClient, user_factory: UserFactory
) -> None:
    admin = await user_factory(email="search-admin@test.com", role=UserRole.ADMIN)
    await user_factory(email="alpha@test.com", role=UserRole.FLEET_MANAGER)
    await user_factory(email="beta@test.com", role=UserRole.VIEWER)
    token = await login_and_get_token(client, admin.email)

    filtered = await client.get(
        "/api/v1/users?role=fleet_manager&search=alpha",
        headers=auth_headers(token),
    )

    assert filtered.status_code == 200
    body = filtered.json()
    assert body["total"] == 1
    assert body["users"][0]["email"] == "alpha@test.com"

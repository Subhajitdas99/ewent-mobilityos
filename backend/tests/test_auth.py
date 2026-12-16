from datetime import timedelta

from httpx import AsyncClient

from app.core.config import settings
from app.core.jwt import create_access_token
from app.models.user import UserRole
from tests.conftest import UserFactory
from tests.helpers import auth_headers, login_and_get_token


async def test_login_success_sets_refresh_cookie(
    client: AsyncClient, user_factory: UserFactory
) -> None:
    await user_factory(email="login@test.com", role=UserRole.VIEWER)

    response = await client.post(
        "/api/v1/auth/login",
        json={"email": "login@test.com", "password": "password123"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["token_type"] == "bearer"
    assert data["expires_in"] == settings.access_token_expires_in
    assert data["access_token"]
    assert "refresh_token" not in data
    assert client.cookies.get(settings.refresh_cookie_name)


async def test_login_is_case_insensitive_for_email(
    client: AsyncClient, user_factory: UserFactory
) -> None:
    await user_factory(email="mixed@test.com")

    response = await client.post(
        "/api/v1/auth/login",
        json={"email": "MIXED@test.com", "password": "password123"},
    )

    assert response.status_code == 200


async def test_login_incorrect_password(
    client: AsyncClient, user_factory: UserFactory
) -> None:
    await user_factory(email="wrongpass@test.com")

    response = await client.post(
        "/api/v1/auth/login",
        json={"email": "wrongpass@test.com", "password": "wrongpassword"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


async def test_login_unknown_email(client: AsyncClient) -> None:
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": "unknown@test.com", "password": "password123"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


async def test_login_inactive_account(
    client: AsyncClient, user_factory: UserFactory
) -> None:
    await user_factory(email="inactive@test.com", is_active=False)

    response = await client.post(
        "/api/v1/auth/login",
        json={"email": "inactive@test.com", "password": "password123"},
    )

    assert response.status_code == 403
    assert "inactive" in response.json()["detail"].lower()


async def test_me_requires_authentication(client: AsyncClient) -> None:
    response = await client.get("/api/v1/auth/me")

    assert response.status_code == 401
    assert response.json()["detail"] == "Not authenticated"


async def test_me_rejects_invalid_token(client: AsyncClient) -> None:
    response = await client.get(
        "/api/v1/auth/me", headers={"Authorization": "Bearer not-a-real-token"}
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid or expired token"


async def test_me_rejects_expired_token(
    client: AsyncClient, user_factory: UserFactory
) -> None:
    user = await user_factory(email="expired@test.com", role=UserRole.VIEWER)
    expired = create_access_token(
        subject=user.id,
        role=user.role.value,
        expires_delta=timedelta(seconds=-5),
    )

    response = await client.get(
        "/api/v1/auth/me", headers={"Authorization": f"Bearer {expired}"}
    )

    assert response.status_code == 401


async def test_me_returns_current_user(
    client: AsyncClient, user_factory: UserFactory
) -> None:
    user = await user_factory(
        email="me@test.com", role=UserRole.FLEET_MANAGER, full_name="Me User"
    )
    token = await login_and_get_token(client, user.email)

    response = await client.get("/api/v1/auth/me", headers=auth_headers(token))

    assert response.status_code == 200
    data = response.json()
    assert data["id"] == str(user.id)
    assert data["email"] == "me@test.com"
    assert data["full_name"] == "Me User"
    assert data["role"] == "fleet_manager"
    assert data["is_active"] is True
    assert "password_hash" not in data


async def test_refresh_rotates_token_and_rejects_reuse(
    client: AsyncClient, user_factory: UserFactory
) -> None:
    await user_factory(email="rotate@test.com")
    await client.post(
        "/api/v1/auth/login",
        json={"email": "rotate@test.com", "password": "password123"},
    )
    old_refresh = client.cookies.get(settings.refresh_cookie_name)
    assert old_refresh

    refresh_response = await client.post("/api/v1/auth/refresh")
    assert refresh_response.status_code == 200
    new_refresh = client.cookies.get(settings.refresh_cookie_name)
    assert new_refresh
    assert new_refresh != old_refresh

    client.cookies.clear()
    client.cookies.set(settings.refresh_cookie_name, old_refresh)
    reuse_response = await client.post("/api/v1/auth/refresh")
    assert reuse_response.status_code == 401


async def test_logout_revokes_refresh_session(
    client: AsyncClient, user_factory: UserFactory
) -> None:
    await user_factory(email="logout@test.com")
    await client.post(
        "/api/v1/auth/login",
        json={"email": "logout@test.com", "password": "password123"},
    )
    assert client.cookies.get(settings.refresh_cookie_name)

    logout_response = await client.post("/api/v1/auth/logout")
    assert logout_response.status_code == 200

    refresh_response = await client.post("/api/v1/auth/refresh")
    assert refresh_response.status_code == 401


async def test_password_hash_is_never_exposed(
    client: AsyncClient, user_factory: UserFactory
) -> None:
    admin = await user_factory(email="hash-admin@test.com", role=UserRole.ADMIN)
    token = await login_and_get_token(client, admin.email)

    response = await client.get("/api/v1/users", headers=auth_headers(token))

    assert response.status_code == 200
    assert "password_hash" not in response.text
    for item in response.json()["users"]:
        assert "password_hash" not in item
        assert "password" not in item


async def test_local_domain_admin_can_login_and_list_users(
    client: AsyncClient, user_factory: UserFactory
) -> None:
    admin = await user_factory(
        email="dev-admin@ewent.local", role=UserRole.ADMIN
    )

    token = await login_and_get_token(client, admin.email)
    me = await client.get("/api/v1/auth/me", headers=auth_headers(token))
    assert me.status_code == 200
    assert me.json()["email"] == "dev-admin@ewent.local"

    listing = await client.get("/api/v1/users", headers=auth_headers(token))
    assert listing.status_code == 200
    emails = [item["email"] for item in listing.json()["users"]]
    assert "dev-admin@ewent.local" in emails


async def test_duplicate_email_is_rejected(
    client: AsyncClient, user_factory: UserFactory
) -> None:
    admin = await user_factory(email="dup-admin@test.com", role=UserRole.ADMIN)
    token = await login_and_get_token(client, admin.email)
    payload = {
        "email": "duplicate@test.com",
        "full_name": "Duplicate User",
        "password": "password123",
        "role": "viewer",
        "is_active": True,
    }

    first = await client.post(
        "/api/v1/users", json=payload, headers=auth_headers(token)
    )
    second = await client.post(
        "/api/v1/users", json=payload, headers=auth_headers(token)
    )

    assert first.status_code == 201
    assert second.status_code == 409

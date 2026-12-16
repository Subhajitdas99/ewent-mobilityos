import os
import tempfile
import uuid
from collections.abc import AsyncGenerator, Awaitable, Callable

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.core.security import hash_password
from app.db.session import Base, get_db
from app.main import app
from app.models import (  # noqa: F401 - register metadata
    Customer,
    MaintenanceRecord,
    RefreshSession,
    Rental,
    User,
    Vehicle,
)
from app.models.user import UserRole


@pytest.fixture
async def db_engine() -> AsyncGenerator[AsyncEngine, None]:
    """Isolated file-based SQLite database per test (no PostgreSQL required)."""
    db_path = os.path.join(
        tempfile.gettempdir(), f"ewent_test_{uuid.uuid4().hex[:10]}.db"
    )
    engine = create_async_engine(
        f"sqlite+aiosqlite:///{db_path}",
        connect_args={"check_same_thread": False},
        echo=False,
    )

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    try:
        yield engine
    finally:
        await engine.dispose()
        if os.path.exists(db_path):
            try:
                os.unlink(db_path)
            except OSError:
                pass


@pytest.fixture
def session_factory(
    db_engine: AsyncEngine,
) -> async_sessionmaker[AsyncSession]:
    return async_sessionmaker(
        db_engine, class_=AsyncSession, expire_on_commit=False
    )


@pytest.fixture
async def client(
    session_factory: async_sessionmaker[AsyncSession],
) -> AsyncGenerator[AsyncClient, None]:
    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        async with session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac
    app.dependency_overrides.clear()


UserFactory = Callable[..., Awaitable[User]]


@pytest.fixture
def user_factory(session_factory: async_sessionmaker[AsyncSession]) -> UserFactory:
    async def create(
        email: str,
        password: str = "password123",
        role: UserRole = UserRole.VIEWER,
        is_active: bool = True,
        full_name: str = "Test User",
    ) -> User:
        async with session_factory() as session:
            user = User(
                email=email.lower(),
                full_name=full_name,
                password_hash=hash_password(password),
                role=role,
                is_active=is_active,
            )
            session.add(user)
            await session.commit()
            await session.refresh(user)
            return user

    return create


async def login_and_get_token(
    client: AsyncClient, email: str, password: str = "password123"
) -> str:
    response = await client.post(
        "/api/v1/auth/login", json={"email": email, "password": password}
    )
    assert response.status_code == 200, response.text
    token: str = response.json()["access_token"]
    return token


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}

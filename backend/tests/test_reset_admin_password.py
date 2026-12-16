import importlib.util
from datetime import UTC, datetime, timedelta
from pathlib import Path
from types import ModuleType

import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.core.security import verify_password
from app.models.refresh_session import RefreshSession
from app.models.user import User, UserRole
from tests.conftest import UserFactory

SessionFactory = async_sessionmaker[AsyncSession]


def _load_cli() -> ModuleType:
    script_path = (
        Path(__file__).resolve().parents[1] / "scripts" / "reset_admin_password.py"
    )
    spec = importlib.util.spec_from_file_location("reset_admin_password_cli", script_path)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


cli = _load_cli()


async def _get_user(session_factory: SessionFactory, email: str) -> User:
    async with session_factory() as session:
        result = await session.execute(select(User).where(User.email == email))
        return result.scalar_one()


async def _add_session(
    session_factory: SessionFactory,
    user_id: object,
    token_hash: str,
    *,
    revoked: bool = False,
) -> None:
    async with session_factory() as session:
        session.add(
            RefreshSession(
                user_id=user_id,
                token_hash=token_hash,
                expires_at=datetime.now(UTC) + timedelta(days=1),
                revoked_at=datetime.now(UTC) if revoked else None,
            )
        )
        await session.commit()


async def test_reset_admin_password_updates_admin_and_revokes_sessions(
    session_factory: SessionFactory, user_factory: UserFactory
) -> None:
    admin = await user_factory(
        email="admin@ewent.local",
        password="old-password-123",
        role=UserRole.ADMIN,
    )
    other = await user_factory(
        email="viewer@test.com",
        password="viewer-password-123",
        role=UserRole.VIEWER,
    )
    await _add_session(session_factory, admin.id, "a" * 64)
    await _add_session(session_factory, admin.id, "b" * 64, revoked=True)
    await _add_session(session_factory, other.id, "c" * 64)

    new_password = "NewStrongPass123!"
    messages: list[str] = []

    code = await cli.reset_admin_password(
        "  ADMIN@ewent.local ",
        new_password,
        session_factory,
        out=messages.append,
    )
    assert code == 0

    refreshed_admin = await _get_user(session_factory, "admin@ewent.local")
    assert verify_password(new_password, refreshed_admin.password_hash)
    assert not verify_password("old-password-123", refreshed_admin.password_hash)
    assert refreshed_admin.password_hash != admin.password_hash
    assert refreshed_admin.is_active is True

    refreshed_other = await _get_user(session_factory, "viewer@test.com")
    assert refreshed_other.password_hash == other.password_hash
    assert verify_password("viewer-password-123", refreshed_other.password_hash)

    async with session_factory() as session:
        sessions = (await session.execute(select(RefreshSession))).scalars().all()
    by_hash = {item.token_hash: item for item in sessions}
    assert by_hash["a" * 64].revoked_at is not None
    assert by_hash["b" * 64].revoked_at is not None
    assert by_hash["c" * 64].revoked_at is None

    output = "\n".join(messages)
    assert new_password not in output
    assert refreshed_admin.password_hash not in output
    assert "admin@ewent.local" in output


async def test_reset_admin_password_unknown_user(
    session_factory: SessionFactory,
) -> None:
    messages: list[str] = []
    code = await cli.reset_admin_password(
        "missing@ewent.local",
        "NewStrongPass123!",
        session_factory,
        out=messages.append,
    )
    assert code == 1
    assert "No user found" in "\n".join(messages)


async def test_reset_admin_password_refuses_non_admin(
    session_factory: SessionFactory, user_factory: UserFactory
) -> None:
    viewer = await user_factory(
        email="viewer@ewent.local",
        password="viewer-password-123",
        role=UserRole.VIEWER,
    )
    messages: list[str] = []
    code = await cli.reset_admin_password(
        "viewer@ewent.local",
        "NewStrongPass123!",
        session_factory,
        out=messages.append,
    )
    assert code == 1
    assert "not an administrator" in "\n".join(messages)

    refreshed = await _get_user(session_factory, "viewer@ewent.local")
    assert refreshed.password_hash == viewer.password_hash
    assert verify_password("viewer-password-123", refreshed.password_hash)


async def test_reset_inactive_admin_warns_but_does_not_activate(
    session_factory: SessionFactory, user_factory: UserFactory
) -> None:
    admin = await user_factory(
        email="inactive-admin@ewent.local",
        password="old-password-123",
        role=UserRole.ADMIN,
        is_active=False,
    )
    await _add_session(session_factory, admin.id, "d" * 64)
    messages: list[str] = []

    new_password = "NewStrongPass123!"
    code = await cli.reset_admin_password(
        "inactive-admin@ewent.local",
        new_password,
        session_factory,
        out=messages.append,
    )
    assert code == 0

    refreshed = await _get_user(session_factory, "inactive-admin@ewent.local")
    assert verify_password(new_password, refreshed.password_hash)
    assert refreshed.is_active is False
    assert any("inactive" in message.lower() for message in messages)

    async with session_factory() as session:
        sessions = (await session.execute(select(RefreshSession))).scalars().all()
    assert sessions[0].revoked_at is not None


async def test_reset_admin_password_rejects_invalid_email(
    session_factory: SessionFactory,
) -> None:
    messages: list[str] = []
    code = await cli.reset_admin_password(
        "not-an-email",
        "NewStrongPass123!",
        session_factory,
        out=messages.append,
    )
    assert code == 1
    assert "valid email" in "\n".join(messages)


def test_prompt_new_password_uses_getpass_twice(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    calls: list[str] = []

    def fake_getpass(prompt: str) -> str:
        calls.append(prompt)
        return "NewStrongPass123!"

    monkeypatch.setattr(cli.getpass, "getpass", fake_getpass)

    assert cli.prompt_new_password() == "NewStrongPass123!"
    assert calls == ["New password: ", "Confirm new password: "]


def test_prompt_new_password_rejects_mismatch() -> None:
    answers = iter(["NewStrongPass123!", "DifferentPass123!"])
    messages: list[str] = []
    result = cli.prompt_new_password(
        prompt=lambda _: next(answers), out=messages.append
    )
    assert result is None
    assert messages == ["ERROR: Passwords do not match."]


def test_prompt_new_password_rejects_short_password() -> None:
    messages: list[str] = []
    result = cli.prompt_new_password(prompt=lambda _: "short", out=messages.append)
    assert result is None
    assert "at least 8" in messages[-1]


def test_prompt_new_password_handles_cancel() -> None:
    def raise_eof(_: str) -> str:
        raise EOFError

    messages: list[str] = []
    result = cli.prompt_new_password(prompt=raise_eof, out=messages.append)
    assert result is None
    assert messages == ["ERROR: Password input cancelled."]

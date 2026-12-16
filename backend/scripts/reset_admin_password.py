"""Safely reset the password of an existing administrator account.

Usage (from the backend directory, with the venv active):

    python scripts/reset_admin_password.py admin@ewent.local

The new password is read interactively twice with getpass and is never echoed
or written to logs. Only an existing admin account can be reset. The account's
active status is preserved (an inactive admin remains inactive), and all
existing active refresh sessions for that admin are revoked in the same
transaction as the password update.
"""

from __future__ import annotations

import argparse
import asyncio
import getpass
import re
import sys
from collections.abc import Callable
from datetime import UTC, datetime
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

sys.path.append(str(Path(__file__).resolve().parents[1]))

from app.core.config import settings  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.models.refresh_session import RefreshSession  # noqa: E402
from app.models.user import User, UserRole  # noqa: E402

MIN_PASSWORD_LENGTH = 8
_EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

PromptFn = Callable[[str], str]
PrintFn = Callable[[str], None]


def prompt_new_password(
    prompt: PromptFn | None = None,
    out: PrintFn = print,
) -> str | None:
    """Read the new password twice. Returns None on cancel/mismatch/invalid."""
    prompt_fn: PromptFn = prompt or getpass.getpass
    try:
        password = prompt_fn("New password: ")
        confirmation = prompt_fn("Confirm new password: ")
    except (EOFError, KeyboardInterrupt):
        out("ERROR: Password input cancelled.")
        return None

    if password != confirmation:
        out("ERROR: Passwords do not match.")
        return None

    if len(password) < MIN_PASSWORD_LENGTH:
        out(f"ERROR: Password must be at least {MIN_PASSWORD_LENGTH} characters.")
        return None

    return password


async def reset_admin_password(
    email: str,
    password: str,
    session_factory: async_sessionmaker[AsyncSession],
    out: PrintFn = print,
) -> int:
    normalized_email = email.strip().lower()
    if not _EMAIL_PATTERN.match(normalized_email):
        out("ERROR: a valid email address is required.")
        return 1

    async with session_factory() as session:
        async with session.begin():
            result = await session.execute(
                select(User).where(User.email == normalized_email)
            )
            user = result.scalar_one_or_none()

            if user is None:
                out(f"ERROR: No user found with email {normalized_email}.")
                return 1

            if user.role != UserRole.ADMIN:
                out(
                    f"ERROR: {normalized_email} is not an administrator. "
                    "Refusing to reset the password."
                )
                return 1

            if not user.is_active:
                out(
                    f"WARNING: {normalized_email} is inactive. The password will "
                    "be reset, but the account will remain inactive."
                )

            user.password_hash = hash_password(password)
            now = datetime.now(UTC)
            sessions_result = await session.execute(
                select(RefreshSession).where(
                    RefreshSession.user_id == user.id,
                    RefreshSession.revoked_at.is_(None),
                )
            )
            active_sessions = sessions_result.scalars().all()
            for refresh_session in active_sessions:
                refresh_session.revoked_at = now
            revoked = len(active_sessions)

    out(
        f"Password updated for administrator {normalized_email}. "
        f"Revoked {revoked} active refresh session(s)."
    )
    return 0


def _parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Reset the password of an existing administrator account."
    )
    parser.add_argument(
        "email",
        help="Email address of the existing administrator account",
    )
    return parser.parse_args(argv)


async def _run(email: str) -> int:
    password = prompt_new_password()
    if password is None:
        return 1

    engine = create_async_engine(settings.database_url, echo=False)
    session_factory = async_sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )
    try:
        return await reset_admin_password(email, password, session_factory)
    finally:
        await engine.dispose()


def main(argv: list[str] | None = None) -> None:
    args = _parse_args(argv)
    raise SystemExit(asyncio.run(_run(args.email)))


if __name__ == "__main__":
    main()

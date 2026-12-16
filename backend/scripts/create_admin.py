"""Create the first administrator account safely.

Usage (from the backend directory, with the venv active):

    $env:ADMIN_EMAIL="admin@example.com"
    $env:ADMIN_PASSWORD="a-strong-password"
    $env:ADMIN_FULL_NAME="System Administrator"   # optional
    python scripts/create_admin.py

Or pass flags:

    python scripts/create_admin.py --email admin@example.com --password "..." --full-name "Admin"

The script refuses to run if any administrator already exists, and never logs
the password or the JWT secret.
"""

from __future__ import annotations

import argparse
import asyncio
import os
import re
import sys
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

sys.path.append(str(Path(__file__).resolve().parents[1]))

from app.core.config import settings  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.models.user import User, UserRole  # noqa: E402


def _parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Create the first admin account.")
    parser.add_argument(
        "--email",
        default=os.getenv("ADMIN_EMAIL", ""),
        help="Admin email (or ADMIN_EMAIL env var)",
    )
    parser.add_argument(
        "--password",
        default=os.getenv("ADMIN_PASSWORD", ""),
        help="Admin password (or ADMIN_PASSWORD env var)",
    )
    parser.add_argument(
        "--full-name",
        default=os.getenv("ADMIN_FULL_NAME", "System Administrator"),
        help="Admin display name (or ADMIN_FULL_NAME env var)",
    )
    return parser.parse_args()


async def create_admin(email: str, password: str, full_name: str) -> int:
    email = email.strip().lower()
    full_name = full_name.strip()

    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
        print("ERROR: a valid ADMIN_EMAIL (or --email) is required.")
        return 1
    if len(password) < 8:
        print("ERROR: ADMIN_PASSWORD (or --password) must be at least 8 characters.")
        return 1

    engine = create_async_engine(settings.database_url, echo=False)
    session_factory = async_sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )

    try:
        async with session_factory() as session:
            existing_email = await session.execute(
                select(User).where(User.email == email)
            )
            if existing_email.scalar_one_or_none() is not None:
                print(f"User already exists with email {email}. Nothing to do.")
                return 0

            existing_admin = await session.execute(
                select(User).where(User.role == UserRole.ADMIN)
            )
            if existing_admin.scalars().first() is not None:
                print(
                    "An administrator already exists. "
                    "Refusing to create another bootstrap admin."
                )
                return 0

            admin = User(
                email=email,
                full_name=full_name or "System Administrator",
                password_hash=hash_password(password),
                role=UserRole.ADMIN,
                is_active=True,
            )
            session.add(admin)
            await session.commit()
            await session.refresh(admin)
            print(f"Admin created: {admin.email} (id={admin.id})")
            return 0
    finally:
        await engine.dispose()


def main() -> None:
    args = _parse_args()
    raise SystemExit(asyncio.run(create_admin(args.email, args.password, args.full_name)))


if __name__ == "__main__":
    main()

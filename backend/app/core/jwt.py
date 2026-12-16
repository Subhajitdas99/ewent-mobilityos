from datetime import UTC, datetime, timedelta
from enum import StrEnum
from typing import Any, cast
from uuid import UUID

from jose import JWTError, jwt

from app.core.config import settings


class TokenType(StrEnum):
    ACCESS = "access"
    REFRESH = "refresh"


def _encode(payload: dict[str, Any]) -> str:
    return cast(
        str,
        jwt.encode(
            payload,
            settings.jwt_secret_key,
            algorithm=settings.jwt_algorithm,
        ),
    )


def create_access_token(
    subject: UUID,
    role: str,
    expires_delta: timedelta | None = None,
) -> str:
    now = datetime.now(UTC)
    expire = now + (
        expires_delta
        if expires_delta is not None
        else timedelta(minutes=settings.jwt_access_token_expire_minutes)
    )
    return _encode(
        {
            "sub": str(subject),
            "role": role,
            "type": TokenType.ACCESS.value,
            "iat": now,
            "exp": expire,
        }
    )


def create_refresh_token(
    subject: UUID,
    jti: str,
    expires_delta: timedelta | None = None,
) -> str:
    now = datetime.now(UTC)
    expire = now + (
        expires_delta
        if expires_delta is not None
        else timedelta(days=settings.jwt_refresh_token_expire_days)
    )
    return _encode(
        {
            "sub": str(subject),
            "jti": jti,
            "type": TokenType.REFRESH.value,
            "iat": now,
            "exp": expire,
        }
    )


def decode_token(
    token: str,
    expected_type: TokenType | None = None,
) -> dict[str, Any] | None:
    """Decode and validate a JWT. Returns None for invalid/expired tokens."""
    try:
        payload: dict[str, Any] = jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
    except JWTError:
        return None

    if expected_type is not None and payload.get("type") != expected_type.value:
        return None

    return payload


def get_token_subject(payload: dict[str, Any]) -> UUID | None:
    sub = payload.get("sub")
    if not isinstance(sub, str):
        return None
    try:
        return UUID(sub)
    except ValueError:
        return None

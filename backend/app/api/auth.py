from datetime import UTC, datetime, timedelta
from typing import Annotated
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.jwt import (
    TokenType,
    create_access_token,
    create_refresh_token,
    decode_token,
    get_token_subject,
)
from app.core.security import hash_token, verify_password
from app.db.session import get_db
from app.models.refresh_session import RefreshSession
from app.models.user import User
from app.schemas.auth import (
    CurrentUserResponse,
    LoginRequest,
    TokenResponse,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def _now() -> datetime:
    return datetime.now(UTC)


def _as_utc(value: datetime) -> datetime:
    """Normalize datetimes loaded from databases without timezone support."""
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value


def _set_refresh_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=settings.refresh_cookie_name,
        value=token,
        max_age=settings.jwt_refresh_token_expire_days * 24 * 60 * 60,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        domain=settings.cookie_domain,
        path="/",
    )


def _clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(
        key=settings.refresh_cookie_name,
        path="/",
        domain=settings.cookie_domain,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
    )


def _issue_refresh_session(db: AsyncSession, user_id: UUID) -> str:
    raw_token = create_refresh_token(subject=user_id, jti=uuid4().hex)
    db.add(
        RefreshSession(
            user_id=user_id,
            token_hash=hash_token(raw_token),
            expires_at=_now()
            + timedelta(days=settings.jwt_refresh_token_expire_days),
        )
    )
    return raw_token


def _access_token_response(user: User) -> TokenResponse:
    return TokenResponse(
        access_token=create_access_token(subject=user.id, role=user.role.value),
        token_type="bearer",
        expires_in=settings.access_token_expires_in,
    )


@router.post("/login", response_model=TokenResponse)
async def login(
    payload: LoginRequest,
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> TokenResponse:
    email = str(payload.email).strip().lower()
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive",
        )

    refresh_token = _issue_refresh_session(db, user.id)
    user.last_login_at = _now()
    await db.commit()

    _set_refresh_cookie(response, refresh_token)
    return _access_token_response(user)


@router.post("/refresh", response_model=TokenResponse)
async def refresh(
    request: Request,
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> TokenResponse:
    raw_token = request.cookies.get(settings.refresh_cookie_name)
    if not raw_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing refresh token",
        )

    payload = decode_token(raw_token, expected_type=TokenType.REFRESH)
    if payload is None:
        _clear_refresh_cookie(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    user_id = get_token_subject(payload)
    if user_id is None:
        _clear_refresh_cookie(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token subject",
        )

    result = await db.execute(
        select(RefreshSession).where(RefreshSession.token_hash == hash_token(raw_token))
    )
    session = result.scalar_one_or_none()

    if (
        session is None
        or session.user_id != user_id
        or session.revoked_at is not None
        or _as_utc(session.expires_at) <= _now()
    ):
        _clear_refresh_cookie(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh session is invalid or revoked",
        )

    user_result = await db.execute(select(User).where(User.id == user_id))
    user = user_result.scalar_one_or_none()

    if user is None or not user.is_active:
        session.revoked_at = _now()
        await db.commit()
        _clear_refresh_cookie(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive",
        )

    # Rotate the refresh token on every use.
    session.revoked_at = _now()
    new_refresh_token = _issue_refresh_session(db, user.id)
    await db.commit()

    _set_refresh_cookie(response, new_refresh_token)
    return _access_token_response(user)


@router.get("/me", response_model=CurrentUserResponse)
async def read_current_user(
    current_user: Annotated[User, Depends(get_current_user)],
) -> User:
    return current_user


@router.post("/logout")
async def logout(
    request: Request,
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict[str, str]:
    raw_token = request.cookies.get(settings.refresh_cookie_name)

    if raw_token:
        result = await db.execute(
            select(RefreshSession).where(
                RefreshSession.token_hash == hash_token(raw_token)
            )
        )
        session = result.scalar_one_or_none()
        if session is not None and session.revoked_at is None:
            session.revoked_at = _now()
            await db.commit()

    _clear_refresh_cookie(response)
    return {"message": "Logged out successfully"}

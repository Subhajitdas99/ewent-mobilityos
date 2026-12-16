from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "EWENT MobilityOS"
    app_version: str = "0.1.0"
    debug: bool = False

    api_v1_prefix: str = "/api/v1"

    database_url: str = Field(
        default="postgresql+asyncpg://postgres:postgres@localhost:5434/ewent_mobility",
        validation_alias="DATABASE_URL",
    )

    cors_origins: list[str] = Field(
        default=["http://localhost:5174"],
        validation_alias="CORS_ORIGINS",
    )

    cors_allow_credentials: bool = True
    cors_allow_methods: list[str] = ["*"]
    cors_allow_headers: list[str] = ["*"]

    # JWT Authentication
    jwt_secret_key: str = Field(
        default="dev-secret-change-in-production",
        validation_alias="JWT_SECRET_KEY",
    )
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 30
    jwt_refresh_token_expire_days: int = 7

    # Refresh token is delivered as an HttpOnly cookie so the browser never
    # exposes it to JavaScript. Set COOKIE_SECURE=true behind HTTPS.
    refresh_cookie_name: str = "ewent_refresh_token"
    cookie_secure: bool = False
    cookie_samesite: Literal["lax", "strict", "none"] = "lax"
    cookie_domain: str | None = None

    # Seed deterministic synthetic demonstration operations data on first startup.
    seed_demo_data: bool = Field(default=True, validation_alias="SEED_DEMO_DATA")

    @property
    def access_token_expires_in(self) -> int:
        return self.jwt_access_token_expire_minutes * 60


settings = Settings()

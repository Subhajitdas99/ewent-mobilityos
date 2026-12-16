"""add refresh sessions for revocable authentication

Revision ID: c1f2a3b4d5e6
Revises: b6e9762d4bd4
Create Date: 2026-12-16 10:00:00.000000

Stores only SHA-256 hashes of refresh tokens. Raw tokens never touch the
database. Downgrade drops the refresh-session table and does not alter users.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "c1f2a3b4d5e6"
down_revision: str | None = "b6e9762d4bd4"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "refresh_sessions",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_refresh_sessions_user_id"),
        "refresh_sessions",
        ["user_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_refresh_sessions_token_hash"),
        "refresh_sessions",
        ["token_hash"],
        unique=True,
    )
    op.create_index(
        op.f("ix_refresh_sessions_expires_at"),
        "refresh_sessions",
        ["expires_at"],
        unique=False,
    )

    # Normalize any legacy enum-name values (e.g. "ADMIN") to canonical values.
    op.execute("UPDATE users SET role = lower(role) WHERE role <> lower(role)")


def downgrade() -> None:
    op.drop_index(
        op.f("ix_refresh_sessions_expires_at"), table_name="refresh_sessions"
    )
    op.drop_index(
        op.f("ix_refresh_sessions_token_hash"), table_name="refresh_sessions"
    )
    op.drop_index(
        op.f("ix_refresh_sessions_user_id"), table_name="refresh_sessions"
    )
    op.drop_table("refresh_sessions")

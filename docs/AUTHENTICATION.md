# Authentication & RBAC (Phase 1.2)

This document describes the authentication and role-based access control
foundation for the EWENT MobilityOS prototype. Authentication covers system
users only. Fleet, Rentals, Customers, Maintenance, Analytics and Settings
continue to display synthetic operational demo data unless noted otherwise.

## Roles

| Role | Purpose |
|------|---------|
| `admin` | Full system access, user and role administration |
| `fleet_manager` | Fleet management, vehicle status, fleet analytics, view rentals/maintenance |
| `operations_staff` | Rental and customer operations, view fleet |
| `maintenance_staff` | Maintenance records and inspections, view vehicle information |
| `viewer` | Read-only access to permitted operational data |

## Permission Matrix

Permissions are defined centrally in `backend/app/core/permissions.py` and
enforced by FastAPI dependencies (`backend/app/api/deps.py`). The frontend
mirror in `frontend/src/types/auth.ts` is used only to hide/disable navigation
and gate routes; it is not the security boundary.

| Permission | admin | fleet_manager | operations_staff | maintenance_staff | viewer |
|------------|:-----:|:-------------:|:----------------:|:-----------------:|:------:|
| `dashboard:view` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `users:list` | ✓ | — | — | — | — |
| `users:create` | ✓ | — | — | — | — |
| `users:read` | ✓ | — | — | — | — |
| `users:update` | ✓ | — | — | — | — |
| `users:toggle_status` | ✓ | — | — | — | — |
| `fleet:view` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `fleet:manage` | ✓ | ✓ | — | — | — |
| `rentals:view` | ✓ | ✓ | ✓ | — | ✓ |
| `rentals:manage` | ✓ | — | ✓ | — | — |
| `customers:view` | ✓ | — | ✓ | — | ✓ |
| `customers:manage` | ✓ | — | ✓ | — | — |
| `maintenance:view` | ✓ | ✓ | — | ✓ | ✓ |
| `maintenance:manage` | ✓ | — | — | ✓ | — |
| `analytics:view` | ✓ | ✓ | — | — | ✓ |
| `settings:view` | ✓ | — | — | — | — |
| `settings:manage` | ✓ | — | — | — | — |

Unauthenticated requests receive `401 Unauthorized`. Authenticated users who
lack the required permission receive `403 Forbidden`.

## Authentication Flow

1. `POST /api/v1/auth/login` verifies the Argon2id password hash and returns a
   short-lived JWT access token (default 30 minutes).
2. A refresh token (default 7 days) is set as an `HttpOnly` cookie
   (`SameSite=Lax`, `Secure` configurable via `COOKIE_SECURE=true`). Only a
   SHA-256 hash of the refresh token is stored in `refresh_sessions`.
3. The frontend keeps the access token in memory only. It is never written to
   `localStorage` or `sessionStorage`.
4. On page load the frontend calls `POST /api/v1/auth/refresh` (cookie is sent
   automatically) to restore a session, then fetches `/auth/me`.
5. Refresh tokens rotate on every use; reusing a rotated token is rejected.
6. `POST /api/v1/auth/logout` revokes the server-side refresh session and
   clears the cookie. Existing access tokens remain valid until expiry (short
   lifetime). No access-token denylist is implemented.

### Why access token in memory + refresh cookie

- The refresh token is never readable by JavaScript (`HttpOnly`) and is not
  stored in browser storage.
- The short-lived access token is only held in a module variable, limiting the
  impact of XSS compared with `localStorage`.
- Trade-off: a full page reload relies on the refresh endpoint to restore the
  session, and `SameSite=Lax` plus HTTPS in production is required to protect
  the cookie. This prototype defaults `COOKIE_SECURE=false` for local HTTP.

## API Endpoints

| Method | Path | Auth | Permission |
|--------|------|------|------------|
| `POST` | `/api/v1/auth/login` | Public | — |
| `POST` | `/api/v1/auth/refresh` | Refresh cookie | — |
| `POST` | `/api/v1/auth/logout` | Public (revokes cookie session) | — |
| `GET` | `/api/v1/auth/me` | Bearer | authenticated |
| `GET` | `/api/v1/users` | Bearer | `users:list` |
| `POST` | `/api/v1/users` | Bearer | `users:create` |
| `GET` | `/api/v1/users/{user_id}` | Bearer | `users:read` |
| `PATCH` | `/api/v1/users/{user_id}` | Bearer | `users:update` |
| `PATCH` | `/api/v1/users/{user_id}/status` | Bearer | `users:toggle_status` |

There is no public registration endpoint. Administrators cannot deactivate
their own account.

## Database Migration

- `users` table (`b6e9762d4bd4`): UUID primary key, unique indexed `email`,
  `full_name`, `password_hash`, indexed `role`, `is_active`,
  `last_login_at`, timestamps.
- `refresh_sessions` table (`c1f2a3b4d5e6`): UUID primary key, `user_id` FK with
  `ON DELETE CASCADE`, unique indexed `token_hash`, `expires_at`, `revoked_at`,
  timestamps.

Upgrade:

```powershell
cd backend
.\.venv\Scripts\python.exe -m alembic upgrade head
```

Downgrade is safe but destructive to auth data only:

- `alembic downgrade b6e9762d4bd4` drops `refresh_sessions`.
- `alembic downgrade 2a6e769d46b6` additionally drops `users`.
- Operational tables (none exist yet) are untouched. Never run downgrade in an
  environment with real user accounts unless intended.

## Development Admin Bootstrap

No default admin account is created automatically. Create the first admin
explicitly from the backend directory:

```powershell
cd backend
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PASSWORD = "use-a-strong-unique-password"
$env:ADMIN_FULL_NAME = "System Administrator"  # optional
.\.venv\Scripts\python.exe scripts\create_admin.py
```

Or via flags:

```powershell
.\.venv\Scripts\python.exe scripts\create_admin.py --email admin@example.com --password "..." --full-name "Admin"
```

The script:

- requires an explicit email and password of at least 8 characters;
- refuses to create a duplicate email;
- refuses to create another bootstrap admin if any admin already exists;
- never prints passwords, password hashes, or JWT secrets.

The email is stored lowercase. After bootstrapping, additional users should be
created by an administrator through the User Management page/API.

### Reset an Existing Admin Password (Development CLI)

If an existing admin's password is unknown, reset it interactively:

```powershell
cd backend
.\.venv\Scripts\python.exe scripts\reset_admin_password.py admin@ewent.local
```

- Prompts twice for the new password with `getpass` (input is not echoed) and
  requires at least 8 matching characters.
- Updates only an existing user whose role is `admin`; unknown users and
  non-admin accounts are refused.
- Preserves `is_active`: an inactive admin is flagged with a warning but is
  never auto-activated.
- Revokes all active refresh sessions for that admin in the same transaction.
- Never prints the raw password or password hash.

> The repository `.env.example` files contain placeholder values only. Never
> commit real `.env` files, passwords, JWT secrets, or tokens. Set a strong
> `JWT_SECRET_KEY` before any shared deployment and set `COOKIE_SECURE=true`
> behind HTTPS.

## Security Notes and Limitations

- Passwords are hashed with Argon2id (`argon2-cffi`); hashes are never returned
  by any API schema.
- JWT signing secret and expiry are configurable through environment variables.
- Login/general responses are intentionally generic for unknown email vs wrong
  password.
- Not production-ready: no rate limiting, account lockout, MFA, email
  verification, password reset, audit log, or token denylist. Refresh-session
  cleanup of expired rows is not automated.
- Synthetic operational demo data is separate from real user/auth records.

## Tests

Backend tests use an isolated per-test SQLite database (no PostgreSQL
required). Frontend tests use Vitest + Testing Library. See `backend/tests/`
and `frontend/src/test/`.

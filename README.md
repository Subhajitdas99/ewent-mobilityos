# EWENT MobilityOS

**Smart Mobility Operations & Intelligence Platform** — An independent concept prototype

[![Project Status](https://img.shields.io/badge/status-prototype-orange)]()
[![License](https://img.shields.io/badge/license-independent%20demo-blue)]()
[![Backend Tests](https://img.shields.io/badge/backend%20tests-155%20passed-brightgreen)]()
[![Frontend Tests](https://img.shields.io/badge/frontend%20tests-22%20passed-brightgreen)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)]()
[![Python](https://img.shields.io/badge/Python-3.12%2B-blue)]()

> **⚠️ Important Disclaimer**  
> EWENT MobilityOS is an **independently developed concept prototype** by Subhajit Das.  
> This is **NOT** an official E-Went Fast Mobility product, internal system, or authorized integration.  
> It is not affiliated with, connected to, or endorsed by E-Went Fast Mobility in any way.  
> All operational data is **synthetic demonstration data** generated algorithmically for portfolio demonstration purposes only.

---

## Overview

EWENT MobilityOS is a full-stack prototype demonstrating a smart mobility business operations platform. It showcases fleet management, rental operations, maintenance tracking, customer management, analytics dashboards, and role-based access control — built with modern TypeScript/React and Python/FastAPI technologies.

The project was built as a portfolio demonstration of full-stack engineering capabilities, including clean architecture, type safety, automated testing, and production-grade patterns (authentication, RBAC, database migrations, API design).

---

## Problem Statement

Mobility service providers need integrated platforms to manage:
- Vehicle fleet lifecycle (acquisition, status, maintenance, retirement)
- Rental operations (booking, overlap detection, start/return, pricing)
- Maintenance scheduling (types, overdue detection, cost tracking, technician assignment)
- Customer management (profiles, rental history, status control)
- Operational analytics (utilization, revenue, fleet distribution, maintenance trends)
- Secure multi-role access (admin, fleet managers, operations staff, maintenance staff, viewers)

This prototype demonstrates a cohesive solution addressing these domains with a focus on data integrity, role-based security, and maintainable architecture.

---

## Project Objectives

- ✅ Demonstrate full-stack TypeScript/React + Python/FastAPI proficiency
- ✅ Implement clean, layered architecture with clear separation of concerns
- ✅ Build comprehensive RBAC with JWT authentication and rotating refresh tokens
- ✅ Design relational database schema with Alembic migrations
- ✅ Create synthetic but realistic demo data for all operational domains
- ✅ Achieve high test coverage with meaningful integration tests
- ✅ Maintain strict type safety across frontend and backend
- ✅ Document architecture, data models, and API contracts

---

## Key Features

| Domain | Capabilities |
|--------|--------------|
| **Authentication** | Argon2id password hashing, JWT access tokens (30 min), rotating refresh tokens (7 days) via HttpOnly cookie, SHA-256 token storage |
| **Authorization** | 5 roles, 21 permissions, centralized matrix, FastAPI dependency enforcement, frontend UI mirror |
| **Fleet Management** | Vehicle CRUD, business codes (VLT-XXXX), status lifecycle, battery/inspection tracking, hub assignment |
| **Rental Operations** | Full lifecycle (UPCOMING→ACTIVE→COMPLETED/OVERDUE), overlap detection, plan-based pricing, vehicle sync |
| **Customer Management** | CRUD with rental history aggregation, status control (active/inactive/blocked) |
| **Maintenance Tracking** | 6 maintenance types, scheduling, overdue detection, cost tracking, start/complete with vehicle sync |
| **Dashboard** | KPIs, 7 chart types (Recharts), activity feed, maintenance alerts, upcoming returns — all computed from DB |
| **Analytics** | 6 tabs (Revenue, Utilization, Fleet, Rentals, Hubs, Maintenance), date-range filtering, synthetic data badges |
| **User Management** | Admin-only CRUD, role assignment, status toggle, pagination, search/filter |
| **Settings** | UI-only demonstration (profile, security, notifications, appearance, preferences, integrations) |

---

## Application Modules

### Dashboard (`/`)
**Fully API-backed** — `GET /api/v1/dashboard/overview` computes all metrics from PostgreSQL.

- **KPIs**: Total/available/rented/maintenance vehicles, active rentals, monthly revenue, utilization rate, avg rental duration, active locations, maintenance due
- **Charts**: Revenue trend (12 mo), Utilization trend (12 mo), Status distribution (pie), Model distribution (pie), Hub performance (bar)
- **Operational Feed**: Recent activity (rental starts, returns, maintenance completions, new customers, payments, overdue alerts), Upcoming returns (next 5), Maintenance alerts (overdue + scheduled)
- **Export Report**: **UI placeholder** — button exists but non-functional

### Fleet Management (`/fleet`)
**Fully API-backed** — `GET/POST/PATCH /api/v1/vehicles`

- Paginated, filterable, sortable table (150+ seeded vehicles)
- Create/edit drawer with validation
- Status badges (Available/Rented/Maintenance/Offline)
- Battery level indicator, inspection dates, mileage
- Client-side CSV export (functional)
- Business code generation (VLT-XXXX)

### Rental Operations (`/rentals`)
**Fully API-backed** — `GET/POST /api/v1/rentals`, `POST /start`, `POST /return`

- 4 status tabs: Active, Upcoming, Completed, Overdue
- Create drawer with customer/vehicle selection, plan, dates, payment status
- Overlap detection prevents double-booking
- Pricing from model weekly reference × plan multiplier
- Start/return actions with automatic vehicle status synchronization
- Booking reference codes (BKG-DEMO-XXXX)

### Customer Management (`/customers`)
**Fully API-backed** — `GET/POST/PATCH /api/v1/customers`

- Paginated, searchable, filterable table (40 seeded customers)
- Status tabs: All, Active, Inactive, Blocked
- Create/edit drawer with full profile fields
- Rental history aggregation (total rentals, total spent, last rental date)
- Detail drawer with rental history view

### Maintenance Management (`/maintenance`)
**Fully API-backed** — `GET/POST /api/v1/maintenance`, `POST /start`, `POST /complete`

- 4 status tabs: All, Overdue, Scheduled, In Progress, Completed
- Create/start/complete drawers
- 6 maintenance types with technician assignment
- Overdue detection via scheduled date
- Cost tracking (illustrative INR pricing)
- Vehicle status sync on start/complete (respects OFFLINE)
- Conflict prevention: blocks overlapping maintenance records

### Analytics (`/analytics`)
**Partially API-backed** — Uses `/dashboard/overview` data + **hardcoded synthetic charts**

- 6 tabs: Revenue, Utilization, Fleet, Rentals, Hubs, Maintenance
- Date-range filter: Last 30 Days / Quarter / Year / All Time
- Revenue by plan (pie), Revenue by hub (bar), Fleet age distribution (**hardcoded**), Hub comparison (table)
- Rental duration trend (**hardcoded monthly values**), Maintenance trends (bar), Maintenance cost trend (area)
- All charts display "Synthetic demo" badges
- **Export Report**: **UI placeholder** — non-functional

### User Management (`/users`) — Admin Only
**Fully API-backed** — `GET/POST/PATCH /api/v1/users`, `PATCH /status`

- Paginated table with search, role filter, status filter
- Create/edit modals with role selection, password validation
- Status toggle (activate/deactivate) with self-protection
- Role badges with color coding

### Settings (`/settings`)
**UI-ONLY — No backend integration**

- 6 tabs: Profile, Security, Notifications, Appearance, Preferences, Integrations
- All controls are **non-functional placeholders** (theme, density, 2FA enable, notification switches, API keys, connected services)
- Exists solely for UI/UX demonstration

---

## Technology Stack

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| React | 18.3.1 | UI framework |
| TypeScript | 5.5.4 | Strict type safety |
| Vite | 5.4.0 | Build tool, HMR |
| Tailwind CSS | 3.4.7 | Utility-first styling |
| React Router | 6.26.0 | Client-side routing |
| TanStack Query | 5.51.0 | Server state management |
| Recharts | 2.12.0 | Data visualization |
| Lucide React | 0.428.0 | Icon system |
| Vitest | 2.1.8 | Unit/integration testing |
| ESLint | 8.57.0 | Linting |
| clsx + tailwind-merge | 2.1.1 / 2.5.0 | Conditional classNames |

### Backend
| Technology | Version | Purpose |
|------------|---------|---------|
| Python | 3.12+ | Runtime |
| FastAPI | 0.115.0+ | Async web framework |
| Pydantic | 2.10.0+ | Validation, settings |
| SQLAlchemy | 2.0.36+ | Async ORM |
| Alembic | 1.13.0+ | Database migrations |
| asyncpg | 0.29.0+ | PostgreSQL driver |
| Argon2 (argon2-cffi) | 23.1.0+ | Password hashing |
| python-jose | 3.3.0+ | JWT encoding/decoding |
| pytest | 8.3.0+ | Testing |
| pytest-asyncio | 0.23.0+ | Async test support |
| Ruff | 0.7.0+ | Linting/formatting |
| MyPy | 1.10.0+ | Static type checking |

### Database
| Technology | Version | Purpose |
|------------|---------|---------|
| PostgreSQL | 16 (Alpine) | Primary database |
| Docker Compose | v2+ | Container orchestration |

### Infrastructure & Testing
| Tool | Purpose |
|------|---------|
| Docker + Docker Compose | Local database, consistent environments |
| Git | Version control |
| GitHub | Remote repository (configured separately) |

---

## System Architecture

```mermaid
flowchart LR
    subgraph FE[Frontend :5174]
        UI[React + TypeScript]
        TQ[TanStack Query]
        RR[React Router 6]
        RC[Recharts]
    end

    subgraph BE[Backend :8002]
        FA[FastAPI]
        SA[SQLAlchemy Async]
        PM[Pydantic Models]
        JWT[JWT + Argon2id]
        RB[RBAC Dependencies]
    end

    subgraph DB[PostgreSQL :5434]
        PG[(PostgreSQL 16)]
        AL[Alembic Migrations]
    end

    UI --> TQ
    TQ -->|REST /api/v1| FA
    FA --> SA
    SA --> PG
    FA -.->|OpenAPI Docs| Swagger[/api/v1/docs]
    FA -.->|OpenAPI Docs| Redoc[/api/v1/redoc]
```

**Data Flow**: Frontend → TanStack Query → FastAPI (REST) → SQLAlchemy (Async) → PostgreSQL

---

## Project Directory Structure

```
ewent-mobilityos/
├── frontend/                      # React + TypeScript + Vite
│   ├── src/
│   │   ├── app/                   # App providers, routing
│   │   ├── components/
│   │   │   ├── ui/                # Primitive components (Button, Card, Table, Drawer, etc.)
│   │   │   └── ...                # Composite components (Sidebar, TopNav, DemoNotice)
│   │   ├── context/               # React Context (AuthContext)
│   │   ├── hooks/                 # Custom hooks (useOperations, useSidebar)
│   │   ├── layouts/               # Page layouts (MainLayout)
│   │   ├── lib/                   # Utilities (api.ts, utils.ts, demo-data.ts)
│   │   ├── pages/                 # Route components (Dashboard, Fleet, Rentals, etc.)
│   │   ├── types/                 # TypeScript types (auth.ts, demo.ts, navigation.ts)
│   │   └── test/                  # Vitest + Testing Library tests
│   ├── public/
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── tailwind.config.js
├── backend/                        # FastAPI + Python
│   ├── app/
│   │   ├── api/                   # FastAPI routers (auth, users, vehicles, rentals, customers, maintenance, dashboard)
│   │   ├── core/                  # Config, security, permissions, JWT
│   │   ├── db/                    # Database session, engine
│   │   ├── models/                # SQLAlchemy models (User, Vehicle, Rental, Customer, MaintenanceRecord, RefreshSession)
│   │   ├── schemas/               # Pydantic request/response schemas
│   │   ├── services/              # Business logic (operations, dashboard, seed, jwt)
│   │   └── repositories/          # Data access (placeholder)
│   ├── scripts/                   # CLI utilities (create_admin.py, reset_admin_password.py)
│   ├── tests/                     # Pytest tests (155 tests)
│   ├── alembic/                   # Database migrations
│   ├── pyproject.toml
│   └── .env.example
├── docs/                           # Documentation
│   ├── ARCHITECTURE.md
│   ├── DATABASE_DESIGN.md
│   ├── AUTHENTICATION.md
│   ├── DEMO_DATA.md
│   ├── DEVELOPMENT_ROADMAP.md
│   └── API_CONVENTIONS.md
├── docker-compose.yml              # PostgreSQL service
├── .env.example                    # Root environment template
└── README.md
```

---

## Database Design and Migrations

### Alembic Migration Chain

| Revision | Description | Tables Created |
|----------|-------------|----------------|
| `2a6e769d46b6` | Initial migration (baseline) | — |
| `b6e9762d4bd4` | Add users table | `users` |
| `c1f2a3b4d5e6` | Add refresh sessions | `refresh_sessions` |
| `e55d1c649c51` | Add operational modules | `customers`, `vehicles`, `rentals`, `maintenance_records` |

### Core Tables

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `users` | Authentication | `id` (UUID, PK), `email` (unique), `full_name`, `password_hash` (Argon2id), `role` (enum), `is_active`, `last_login_at` |
| `refresh_sessions` | Refresh token storage | `id` (UUID, PK), `user_id` (FK→users, CASCADE), `token_hash` (SHA-256, unique), `expires_at`, `revoked_at` |
| `customers` | Customer profiles | `id` (UUID, PK), `code` (CUS-XXXX), `name`, `email`, `phone`, `status` (active/inactive/blocked), `license_number`, `address`, `joined_date` |
| `vehicles` | Fleet vehicles | `id` (UUID, PK), `code` (VLT-XXXX), `model` (Maki/Lightning/Marium), `license_plate`, `status` (available/rented/maintenance/offline), `hub`, `battery_level`, `last_inspection`, `next_service_date`, `total_km` |
| `rentals` | Rental operations | `id` (UUID, PK), `code` (RNT-XXXX), `booking_reference` (BKG-DEMO-XXXX), `customer_id` (FK), `vehicle_id` (FK), `plan`, `status` (upcoming/active/completed/overdue), `start_date`, `end_date`, `actual_return_date`, `total_amount` (INR paise), `payment_status`, `pickup_location`, `return_location` |
| `maintenance_records` | Maintenance tracking | `id` (UUID, PK), `code` (MNT-XXXX), `vehicle_id` (FK), `type` (6 types), `status` (scheduled/in_progress/completed/overdue), `scheduled_date`, `completed_date`, `cost`, `description`, `technician`, `hub` |

### Indexing Strategy
- Primary keys: UUID with `gen_random_uuid()`
- Foreign keys: Indexed for join performance
- Business codes: Unique indexes (`code`, `license_plate`, `email`, `booking_reference`)
- Status columns: Indexed for filtering
- Date columns: Indexed for range queries
- Hub/location: Indexed for geographic queries

### Triggers
- `updated_at` trigger on all tables with `updated_at` column

---

## Authentication and Role-Based Access Control

### Roles and Purpose

| Role | Purpose |
|------|---------|
| `admin` | Full system access, user and role administration |
| `fleet_manager` | Fleet management, vehicle status, fleet analytics, view rentals/maintenance |
| `operations_staff` | Rental and customer operations, view fleet |
| `maintenance_staff` | Maintenance records and inspections, view vehicle information |
| `viewer` | Read-only access to permitted operational data |

### Permission Matrix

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

*Permissions defined in `backend/app/core/permissions.py`, enforced via `require_permission` FastAPI dependency. Frontend mirror in `frontend/src/types/auth.ts` used only for UI gating.*

### Authentication Flow

1. `POST /api/v1/auth/login` — Verifies Argon2id hash, returns JWT access token (30 min), sets refresh token as HttpOnly cookie (`SameSite=Lax`)
2. Refresh token (7 days) — SHA-256 hash stored in `refresh_sessions`; rotates on every use; reuse detection revokes session
3. Frontend stores access token **in memory only** (never `localStorage`/`sessionStorage`)
4. On page load: `POST /api/v1/auth/refresh` (cookie sent automatically) → `GET /api/v1/auth/me`
5. `POST /api/v1/auth/logout` — Revokes server-side session, clears cookie; access tokens valid until expiry (no denylist)

### Security Notes
- Generic login errors (prevents user enumeration)
- CORS configurable via `CORS_ORIGINS`
- `COOKIE_SECURE=false` for local HTTP; must be `true` behind HTTPS
- No rate limiting, account lockout, MFA, email verification, password reset flow, audit logging, or refresh-session cleanup job (prototype limitations)

---

## Synthetic Demo Data and Disclaimer

### What "Synthetic Demo Data" Means
- **All operational records are algorithmically generated** — vehicles, customers, rentals, maintenance, dashboard metrics
- **No real E-Went data** — no connection to GPS, IoT, payment, email, SMS, or any external E-Went system
- **Deterministic seed** — identical data on every fresh database (fixed algorithms, index-based patterns)
- **Asia/Kolkata timezone (IST, UTC+5:30)** — all business dates
- **INR currency** — stored as integer paise, displayed with `formatCurrency()` / `formatCurrencyCompact()`

### Seed Service
- Location: `backend/app/services/seed.py` → `seed_demo_operations()`
- Triggered on startup via `app/main.py` lifespan when `SEED_DEMO_DATA=true` (default)
- Runs **only when all operational tables are empty** — subsequent restarts skip seeding
- Set `SEED_DEMO_DATA=false` to disable

### Seed Counts (Approximate)
| Entity | Count | Description |
|--------|-------|-------------|
| Vehicles | 150 | 3 models × 5 hubs × status distribution |
| Customers | 40 | Bengali names, synthetic Kolkata addresses |
| Rentals | ~100 | Active, upcoming, completed, overdue |
| Maintenance | 85 | Scheduled, in_progress, completed, overdue |

### Pricing Reference (Illustrative Only)
| Model | Weekly (INR) | Source |
|-------|--------------|--------|
| Maki | 1,260 | E-Went website reference |
| Lightning | 1,680 | E-Went website reference |
| Marium | 1,575 | E-Went website reference |

**Calculation**: Monthly = Weekly × 4; Daily = Weekly ÷ 7; Hourly = Daily ÷ 24  
**Disclaimer shown in UI**: *"Weekly prices are publicly listed website reference prices, not verified internal tariffs. Monthly amounts and maintenance costs are illustrative synthetic demo pricing."*

### Dashboard Analytics Source
All KPIs and charts computed from seeded database via `app/services/dashboard.py`:
- Revenue/utilization charts: 12 months grouped by rental `start_date`
- Status/Model/Hub distributions: Current DB counts
- Maintenance trends: 6 months by `scheduled_date`
- Activity feed: Generated from recent DB records

### UI Disclaimer
Every page renders the `DemoNotice` component:
> *"Independent Prototype — All operational records, customers, vehicles, locations and performance metrics are synthetic demonstration data. This platform is not affiliated with or connected to E-Went's internal systems."*

---

## Prerequisites

- **OS**: Windows 11 (or Linux/macOS)
- **Python**: 3.12+
- **Node.js**: 20+
- **npm**: 10+
- **Docker**: 24+ & Docker Compose v2+

---

## Local Development Setup

### 1. Clone and Navigate

```powershell
cd F:\ewent-mobilityos
```

### 2. Environment Setup

```powershell
# Copy environment templates
Copy-Item .env.example .env
Copy-Item frontend\.env.example frontend\.env.local
Copy-Item backend\.env.example backend\.env
```

### 3. Start PostgreSQL Database

```powershell
docker-compose up -d
```

Verify database is healthy:
```powershell
docker-compose ps
docker-compose logs postgres
```

### 4. Run Database Migrations

```powershell
cd backend
.\.venv\Scripts\python.exe -m alembic upgrade head
```

### 5. Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
```

### 6. Run Backend

```powershell
uvicorn app.main:app --reload --port 8002
```

Backend available at:
- API: `http://localhost:8002/api/v1`
- Swagger UI: `http://localhost:8002/api/v1/docs`
- ReDoc: `http://localhost:8002/api/v1/redoc`
- Health: `http://localhost:8002/api/v1/health`

### 7. Frontend Setup

```powershell
cd frontend
npm install
```

### 8. Run Frontend

```powershell
npm run dev
```

Frontend available at: `http://localhost:5174`

### 9. Create First Admin User (Optional)

After backend is running and database initialized:

```powershell
cd backend
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PASSWORD = "use-a-strong-unique-password"
$env:ADMIN_FULL_NAME = "System Administrator"
.\.venv\Scripts\python.exe scripts\create_admin.py
```

The script refuses duplicate emails and will not create a second bootstrap admin. It never prints secrets.

---

## Default Local URLs

| Service | URL |
|---------|-----|
| Frontend (Vite) | `http://localhost:5174` |
| Backend API | `http://localhost:8002/api/v1` |
| Swagger UI | `http://localhost:8002/api/v1/docs` |
| ReDoc | `http://localhost:8002/api/v1/redoc` |
| Health Check | `http://localhost:8002/api/v1/health` |
| PostgreSQL | `localhost:5434` (host) / `5432` (container) |

---

## Running Tests

### Backend Tests

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
pytest -v
# Or: pytest --tb=short
```

**Latest verified run**: 155 tests passed (82.96s) — covers auth, RBAC, CRUD, business logic, dashboard computation.

### Frontend Tests

```powershell
cd frontend
npm test
```

**Latest verified run**: 22 tests passed — covers auth context, protected routes, sidebar navigation, login form, API client.

### Type & Lint Checks

```powershell
# Frontend
cd frontend
npm run typecheck  # tsc --noEmit
npm run lint       # eslint . --max-warnings 0
npx tsc -b         # Build check

# Backend
cd backend
.\.venv\Scripts\python.exe -m ruff check .
.\.venv\Scripts\python.exe -m mypy app/
```

All checks pass in latest verified run.

---

## Known Limitations

### Explicitly Not Implemented (Prototype Scope)

| Category | Missing Capabilities |
|----------|---------------------|
| **Real-time** | No WebSocket/SSE, no push-based updates |
| **Integrations** | No GPS/IoT telemetry, no payment gateway (Stripe), no email/SMS (SendGrid), no calendar sync |
| **Security** | No rate limiting, no audit logging, no account lockout/MFA, no email verification/password reset, no token denylist |
| **Export** | Analytics/Dashboard "Export Report" buttons are **UI placeholders**; Fleet CSV export works client-side |
| **Settings** | Entire Settings page is **UI-only** — no backend endpoints, all controls non-functional |
| **Analytics** | Fleet age chart is **hardcoded**; rental duration trend uses **hardcoded monthly values**; other charts use seeded DB data |
| **File Upload** | No document upload (registration, insurance, invoices) |
| **Testing** | No E2E browser tests (Playwright) |
| **Operations** | No multi-tenancy, no production deployment infra, no CI/CD pipeline |
| **Data Evolution** | Static seed — same data every fresh DB; no temporal data evolution |

### Prototype Disclaimer
> This prototype is **not production-ready**. It demonstrates architecture, patterns, and capabilities for portfolio purposes.

---

## Security Considerations

### Implemented
- Argon2id password hashing (time_cost=3, memory_cost=65536, parallelism=4)
- JWT HS256 with 30-min access tokens, 7-day rotating refresh tokens
- Refresh tokens: SHA-256 hashed in DB, delivered via HttpOnly cookie (`SameSite=Lax`)
- Access tokens never persisted to browser storage
- RBAC enforced at API layer via FastAPI dependencies
- CORS configured via environment variables
- Generic authentication error messages

### Not Implemented (Future)
- API rate limiting
- Audit logging
- Account lockout / MFA
- Email verification / password reset flow
- Access-token denylist for immediate revocation
- Refresh-session cleanup job
- Penetration testing, dependency scanning, secret rotation

---

## Future Improvements

### Phase 2: Advanced Features (Planned)
- In-app notification center + email (SendGrid/Resend)
- Document management (vehicle docs, rental agreements, maintenance invoices)
- Analytics CSV/PDF export + scheduled reports
- Telematics API (GPS, odometer), payment gateway (Stripe), accounting export

### Phase 3: Platform Maturity (Planned)
- Multi-tenancy (organization model, data isolation, invitations)
- Advanced UI/UX (theme persistence, keyboard shortcuts, command palette, drag-and-drop)
- Developer experience (rate limiting, webhooks, API keys, OpenAPI client generation)
- Observability (structured logging, Prometheus metrics, OpenTelemetry tracing, Sentry)

### Phase 4: Production Ready (Planned)
- Security hardening (pen testing, dependency scanning, GDPR compliance)
- Performance (query optimization, Redis caching, CDN, connection pooling, load testing)
- Deployment (GitHub Actions CI/CD, staging, K8s/Docker Swarm, blue-green, disaster recovery)
- Documentation (user guides, API reference, admin manual, troubleshooting, changelog)

---

## Author and Contact

**Subhajit Das**

- GitHub: [https://github.com/Subhajitdas99](https://github.com/Subhajitdas99)
- LinkedIn: [https://linkedin.com/in/subhajit-das-8207ab240/](https://linkedin.com/in/subhajit-das-8207ab240/)

---

## License / Usage Notice

This is an **independent demonstration project**. All rights reserved.

- Not for production use
- Not affiliated with E-Went Fast Mobility
- No warranty expressed or implied
- Intended for portfolio demonstration and technical discussion only

---

## Documentation References

- [Architecture Decisions](docs/ARCHITECTURE.md)
- [Database Design](docs/DATABASE_DESIGN.md)
- [Authentication & RBAC](docs/AUTHENTICATION.md)
- [Demo Data Architecture](docs/DEMO_DATA.md)
- [Development Roadmap](docs/DEVELOPMENT_ROADMAP.md)
- [API Conventions](docs/API_CONVENTIONS.md)
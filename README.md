# EWENT MobilityOS

Smart Mobility Operations & Intelligence Platform

An independent demonstration project by Subhajit Das. This is NOT an official E-Went product.

## Overview

EWENT MobilityOS is a prototype platform for fleet management, rental operations, maintenance tracking, and analytics for mobility service providers. It demonstrates a full-stack TypeScript/React + Python/FastAPI application with PostgreSQL, authentication, RBAC, and synthetic demonstration data.

## Technology Stack

### Frontend
- React 18 + TypeScript
- Vite 5
- Tailwind CSS 3
- React Router 6
- TanStack Query 5
- Recharts 2
- Lucide React

### Backend
- Python 3.12
- FastAPI
- Pydantic 2 + Pydantic Settings
- SQLAlchemy 2.0 (Async)
- Alembic
- PostgreSQL (asyncpg)
- Argon2id password hashing + JWT (python-jose)
- Pytest

### Infrastructure
- Docker + Docker Compose
- Environment-based configuration

## Project Structure

```
ewent-mobilityos/
├── frontend/                 # React + TypeScript + Vite
│   ├── src/
│   │   ├── app/             # App-level components
│   │   ├── components/      # Shared UI components
│   │   ├── features/        # Feature-specific components
│   │   ├── layouts/         # Page layouts
│   │   ├── pages/           # Page components
│   │   ├── hooks/           # Custom React hooks
│   │   ├── lib/             # Utilities and helpers
│   │   ├── types/           # TypeScript types
│   │   └── assets/          # Static assets
│   └── public/
├── backend/                  # FastAPI + Python
│   ├── app/
│   │   ├── api/             # API routes
│   │   ├── core/            # Configuration
│   │   ├── db/              # Database session
│   │   ├── models/          # SQLAlchemy models
│   │   ├── schemas/         # Pydantic schemas
│   │   ├── services/        # Business logic
│   │   └── repositories/    # Data access
│   ├── scripts/             # Admin bootstrap, seed utilities
│   ├── tests/               # Pytest tests
│   └── alembic/             # Database migrations
├── docs/                     # Documentation
├── docker-compose.yml        # PostgreSQL service
├── .env.example             # Environment template
└── README.md
```

## Prerequisites

- Windows 11 (or Linux/macOS)
- Python 3.12+
- Node.js 20+
- npm 10+
- Docker 24+ & Docker Compose v2+

## Quick Start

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

### 4. Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
```

Run backend:
```powershell
uvicorn app.main:app --reload --port 8002
```

Backend will be available at:
- API: http://localhost:8002/api/v1
- Docs: http://localhost:8002/api/v1/docs
- Health: http://localhost:8002/api/v1/health

Run backend tests:
```powershell
pytest -v
```

### 5. Frontend Setup

```powershell
cd frontend
npm install
```

Run frontend:
```powershell
npm run dev
```

Frontend will be available at: http://localhost:5174

Build frontend:
```powershell
npm run build
```

Type check:
```powershell
npm run typecheck
```

Lint:
```powershell
npm run lint
```

Run frontend tests:
```powershell
npm test
```

### 6. Create First Admin User

After the backend is running and the database is initialized (tables created automatically via seed service on first startup), create an admin account:

```powershell
cd backend
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PASSWORD = "use-a-strong-unique-password"
$env:ADMIN_FULL_NAME = "System Administrator"
.\.venv\Scripts\python.exe scripts\create_admin.py
```

The script refuses duplicate emails and will not create a second bootstrap admin. It never prints secrets. Use strong unique values, never commit them, and keep the password out of shell history where possible.

## Synthetic Demo Data

**Important:** All operational data (vehicles, customers, rentals, maintenance records, dashboard metrics) is **synthetic demonstration data** generated deterministically by the seed service on first application startup when `SEED_DEMO_DATA=true` (default). This data:

- Is not real E-Went data
- Is not connected to any external systems (GPS, IoT, payments, email, SMS)
- Uses publicly listed E-Went website reference prices for weekly rates (illustrative only)
- Is regenerated identically on every fresh database
- Carries a visible disclaimer on all pages via the `DemoNotice` component

Set `SEED_DEMO_DATA=false` in `.env` to disable automatic seeding.

## Development Ports

| Service | Port |
|---------|------|
| Frontend (Vite) | 5174 |
| Backend (FastAPI) | 8002 |
| PostgreSQL | 5434 (host) / 5432 (container) |

## Database Management

### Run Migrations

```powershell
cd backend
.\.venv\Scripts\python.exe -m alembic upgrade head
```

### Create New Migration

```powershell
alembic revision --autogenerate -m "description"
```

## Authentication & RBAC

See [docs/AUTHENTICATION.md](docs/AUTHENTICATION.md) for the authentication flow, permission matrix, security notes and API endpoint list.

### Reset an Existing Admin Password (Development CLI)

If an existing admin's password is unknown, reset it interactively:

```powershell
cd backend
.\.venv\Scripts\python.exe scripts\reset_admin_password.py admin@ewent.local
```

- Prompts twice for the new password with `getpass` (input is not echoed) and requires at least 8 matching characters.
- Updates only an existing user whose role is `admin`; unknown users and non-admin accounts are refused.
- Preserves `is_active`: an inactive admin is flagged with a warning but is never auto-activated.
- Revokes all active refresh sessions for that admin in the same transaction.
- Never prints the raw password or password hash.

## Project Status

**Phase 1.4 — Core Domain Features Complete:**

- ✅ **Authentication & RBAC**: Argon2id password hashing, JWT access tokens (30 min), rotating refresh tokens (7 days) stored as SHA-256 hashes delivered via HttpOnly cookie. 5 roles (admin, fleet_manager, operations_staff, maintenance_staff, viewer) with centralized permission matrix enforced by FastAPI dependencies.
- ✅ **Fleet Management**: Vehicle CRUD API with pagination, filtering, sorting. Business code generation (VLT-XXXX). Status validation (cannot manually set RENTED/MAINTENANCE). Frontend: Fleet page with table, create/edit drawer, search/filter, pagination.
- ✅ **Customer Management**: Customer CRUD API with search, status management. Rental history aggregation. Frontend: Customers page with table, create/edit drawer, tabs, rental history view.
- ✅ **Rental Operations**: Rental CRUD API with lifecycle (UPCOMING → ACTIVE → COMPLETED/OVERDUE). Availability checking with overlap detection. Pricing calculation from model weekly reference rates. Start/return actions with vehicle status sync. Frontend: Rentals page with 4 tabs (Active/Upcoming/Completed/Overdue), create drawer, start/return actions.
- ✅ **Maintenance Tracking**: Maintenance CRUD API with types, scheduling, overdue detection, cost tracking. Start/complete actions with vehicle status sync. Frontend: Maintenance page with 4 tabs, create/start/complete drawers, filtering.
- ✅ **Dashboard & Analytics**: Real-time dashboard computed from database (`/api/v1/dashboard/overview`). KPIs, revenue/utilization charts, status/model/hub distributions, rental duration trends, maintenance trends, recent activity, upcoming returns, maintenance alerts. Analytics page with 6 tabs, date-range filtering, Recharts visualizations, INR formatting, Asia/Kolkata timezone.

### Limitations (Explicitly Not Implemented)

- Real-time GPS/IoT telemetry
- Payment gateway integration
- Email/SMS notifications
- WebSocket/SSE real-time updates
- Rate limiting middleware
- Audit logging
- CSV/PDF export (Analytics "Export Report" button is a UI placeholder)
- File/document upload (registration, insurance, invoices)
- E2E browser tests (Playwright)
- Multi-tenancy
- Production deployment infrastructure

This prototype is not production-ready.

## Next Steps

- Implement database seed verification and reset utilities
- Add CSV export for Analytics page
- Add rate limiting and audit logging
- Implement E2E tests with Playwright
- Add notification system (email + in-app)
- Document API with OpenAPI examples

## License

This is an independent demonstration project. All rights reserved.
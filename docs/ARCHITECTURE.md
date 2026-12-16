# Architecture Decisions

## Overview

EWENT MobilityOS follows a clean, modular architecture separating frontend and backend concerns while maintaining type safety across the stack. The application is a full-stack prototype demonstrating fleet management, rental operations, maintenance tracking, and analytics.

## High-Level Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Frontend      │────▶│    Backend      │────▶│   Database      │
│   (React/TS)    │     │   (FastAPI)     │     │  (PostgreSQL)   │
│   Port: 5174    │     │   Port: 8002    │     │   Port: 5434    │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

Data flow: Frontend → TanStack Query → FastAPI (REST) → SQLAlchemy (Async) → PostgreSQL

## Frontend Architecture

### Structure
- **App Layer**: Routing, providers, global state (`src/app/`)
- **Layouts**: Page shells (MainLayout with sidebar + top nav) (`src/layouts/`)
- **Pages**: Route-level components (`src/pages/`)
- **Components/UI**: Reusable primitive components (Button, Card, Table, Drawer, Tabs, Select, Badge, etc.) (`src/components/ui/`)
- **Hooks**: Custom React hooks for data fetching and mutations (`src/hooks/`)
- **Lib**: Utilities, helpers, API client (`src/lib/`)
- **Types**: Shared TypeScript types (`src/types/`)
- **Context**: React Context for authentication state (`src/context/`)

### Design Principles
- **Component Composition**: Favor composition over inheritance
- **Type Safety**: Strict TypeScript, no `any`
- **Server State**: TanStack Query for caching, synchronization, invalidation
- **Styling**: Tailwind CSS with custom design system (navy color palette)
- **Responsive**: Mobile-first, tablet/desktop breakpoints
- **Accessibility**: Semantic HTML, ARIA labels, focus management

### State Management
- **Server State**: TanStack Query (React Query) — all operational data
- **Client State**: React Context + useReducer for auth, UI state
- **Forms**: Controlled components with native validation (React Hook Form not used)
- **URL State**: React Router 6 for navigation and route params

### Key Components
- **MainLayout**: Persistent sidebar navigation (role-aware) + top nav with user menu
- **ProtectedRoute**: Wrapper enforcing authentication and permission checks
- **DemoNotice**: Banner on all pages disclosing synthetic demo data
- **Drawer**: Slide-over panels for create/edit forms (Fleet, Rentals, Customers, Maintenance)

## Backend Architecture

### Structure
- **API Layer**: FastAPI routers (`app/api/`) — request/response handling, validation, permissions
- **Core**: Configuration, security, middleware (`app/core/`)
- **DB**: Database session, engine, base model (`app/db/`)
- **Models**: SQLAlchemy ORM models (`app/models/`)
- **Schemas**: Pydantic request/response schemas (`app/schemas/`)
- **Services**: Business logic, orchestration, data transformation (`app/services/`)
- **Scripts**: CLI utilities (admin bootstrap, password reset) (`scripts/`)

### Design Principles
- **Layer Separation**: Clear boundaries between API, services, repositories
- **Dependency Injection**: FastAPI `Depends` for database sessions, auth, permissions
- **Async First**: async/await throughout for I/O operations
- **Validation**: Pydantic for request/response validation with camelCase aliases
- **Error Handling**: Structured error responses via `ApiError` exception class

### API Design
- **RESTful**: Resource-oriented endpoints under `/api/v1/`
- **Versioning**: URL-based (`/api/v1/`)
- **Pagination**: Offset-based with `page` and `page_size` (max 500)
- **Filtering**: Query parameters (`status`, `model`, `hub`, `search`, etc.)
- **OpenAPI**: Auto-generated docs at `/api/v1/docs` (Swagger UI) and `/api/v1/redoc`

### Implemented Endpoints

| Module | Endpoints |
|--------|-----------|
| **Auth** | `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` |
| **Users** | `GET /users`, `POST /users`, `GET /users/{id}`, `PATCH /users/{id}`, `PATCH /users/{id}/status` |
| **Vehicles** | `GET /vehicles`, `POST /vehicles`, `GET /vehicles/{id}`, `PATCH /vehicles/{id}` |
| **Rentals** | `GET /rentals`, `POST /rentals`, `GET /rentals/{id}`, `POST /rentals/{id}/start`, `POST /rentals/{id}/return` |
| **Customers** | `GET /customers`, `POST /customers`, `GET /customers/{id}`, `PATCH /customers/{id}` |
| **Maintenance** | `GET /maintenance`, `POST /maintenance`, `GET /maintenance/{id}`, `POST /maintenance/{id}/start`, `POST /maintenance/{id}/complete` |
| **Dashboard** | `GET /dashboard/overview` |

### Service Layer

Key services in `app/services/`:
- **operations.py**: Business logic for vehicle/rental/customer/maintenance operations (code generation, pricing, status transitions, conflict detection)
- **dashboard.py**: Aggregates all dashboard analytics from database (KPIs, charts, distributions, trends, activity feed)
- **seed.py**: Deterministic synthetic data generation for demo purposes (150 vehicles, 40 customers, ~100 rentals, 85 maintenance records)
- **jwt.py**: Token creation, decoding, validation

### Authentication & RBAC

- **JWT Access Tokens**: 30-minute expiry, HS256, stored in memory only (never localStorage)
- **Refresh Tokens**: 7-day expiry, SHA-256 hashed in `refresh_sessions` table, delivered via HttpOnly cookie (`SameSite=Lax`)
- **Token Rotation**: Refresh tokens rotate on every use; reuse detection revokes session
- **Roles**: `admin`, `fleet_manager`, `operations_staff`, `maintenance_staff`, `viewer`
- **Permissions**: Centralized in `app/core/permissions.py`, enforced by `require_permission` dependency
- **Frontend Mirror**: `frontend/src/types/auth.ts` used only for UI gating (not security boundary)

## Database Architecture

### Configuration
- **ORM**: SQLAlchemy 2.0 with async support
- **Driver**: asyncpg for PostgreSQL
- **Migrations**: Alembic with async support
- **Connection Pool**: Configured for development

### Naming Conventions
- Tables: `snake_case`, plural (e.g., `vehicles`, `rentals`, `maintenance_records`)
- Columns: `snake_case`
- Foreign Keys: `{table}_id`
- Indexes: `ix_{table}_{column}`
- Primary Keys: UUID (`id`)
- Business Codes: Human-readable prefixes (`VLT-`, `RNT-`, `CUS-`, `MNT-`, `BKG-`)

### Base Model
All models inherit from `BaseModel` (`app/models/base.py`) providing:
- `id`: UUID primary key (`gen_random_uuid()`)
- `created_at`: Timestamp with timezone (`now()`)
- `updated_at`: Timestamp with timezone (`now()`)

### Applied Migrations (Alembic)

| Revision | Description | Tables Created |
|----------|-------------|----------------|
| `2a6e769d46b6` | Initial migration | — (baseline) |
| `b6e9762d4bd4` | Add users table | `users` |
| `c1f2a3b4d5e6` | Add refresh sessions | `refresh_sessions` |
| `e55d1c649c51` | Add operational modules | `customers`, `vehicles`, `rentals`, `maintenance_records` |

### Actual Tables

#### users (auth)
- `id` (UUID, PK)
- `email` (unique, indexed)
- `full_name`
- `password_hash` (Argon2id)
- `role` (enum: admin, fleet_manager, operations_staff, maintenance_staff, viewer)
- `is_active` (boolean)
- `last_login_at` (timestamp)
- `created_at`, `updated_at`

#### refresh_sessions (auth)
- `id` (UUID, PK)
- `user_id` (FK → users, CASCADE)
- `token_hash` (SHA-256, unique, indexed)
- `expires_at` (timestamp)
- `revoked_at` (timestamp, nullable)
- `created_at`, `updated_at`

#### customers
- `id` (UUID, PK)
- `code` (unique, indexed, format: `CUS-XXXX`)
- `name`
- `email` (unique, indexed)
- `phone`
- `status` (enum: active, inactive, blocked)
- `license_number`
- `address`
- `joined_date` (date)
- `created_at`, `updated_at`

#### vehicles
- `id` (UUID, PK)
- `code` (unique, indexed, format: `VLT-XXXX`)
- `model` (Maki, Lightning, Marium)
- `license_plate` (unique, indexed)
- `status` (enum: available, rented, maintenance, offline)
- `hub` (indexed, Salt Lake Sector V / New Town / Rajarhat / Dum Dum / Esplanade)
- `battery_level` (0-100)
- `last_inspection` (date)
- `next_service_date` (date)
- `total_km`
- `created_at`, `updated_at`

#### rentals
- `id` (UUID, PK)
- `code` (unique, indexed, format: `RNT-XXXX`)
- `booking_reference` (unique, indexed, format: `BKG-DEMO-XXXX`)
- `customer_id` (FK → customers, RESTRICT)
- `vehicle_id` (FK → vehicles, RESTRICT)
- `plan` (enum: hourly, daily, weekly, monthly)
- `status` (enum: active, upcoming, completed, overdue)
- `start_date`, `end_date` (date, indexed)
- `actual_return_date` (date, nullable)
- `total_amount` (integer, INR paise)
- `payment_status` (enum: paid, pending, failed, refunded)
- `pickup_location`, `return_location`
- `created_at`, `updated_at`

#### maintenance_records
- `id` (UUID, PK)
- `code` (unique, indexed, format: `MNT-XXXX`)
- `vehicle_id` (FK → vehicles, RESTRICT)
- `type` (enum: battery_inspection, brake_inspection, tyre_inspection, electrical_inspection, general_servicing, safety_inspection)
- `status` (enum: scheduled, in_progress, completed, overdue)
- `scheduled_date` (date, indexed)
- `completed_date` (date, nullable)
- `cost` (integer, INR paise)
- `description` (text)
- `technician`
- `hub` (indexed)
- `created_at`, `updated_at`

## Security Considerations

### Implemented (Phase 1.2+)
- CORS configured via environment variables (`CORS_ORIGINS`)
- JWT-based authentication with rotating refresh tokens
- Role-based access control (RBAC) enforced at API layer
- Argon2id password hashing
- HttpOnly refresh token cookie (`SameSite=Lax`, `Secure` configurable)
- Access tokens never persisted to browser storage
- Generic error messages for login (prevents user enumeration)

### Not Implemented (Future)
- API rate limiting
- Audit logging
- Account lockout / MFA
- Email verification / password reset flow
- Token denylist for immediate access token revocation
- Refresh session cleanup job

## Deployment Architecture (Future)

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   CDN       │────▶│  Frontend   │────▶│  Load       │
│  (Static)   │     │  (Nginx)    │     │  Balancer   │
└─────────────┘     └─────────────┘     └──────┬──────┘
                                                │
                     ┌─────────────┐            │
                     │  Database   │◀───────────┤
                     │ (PostgreSQL)│            │
                     └─────────────┘            │
                                                ▼
                     ┌─────────────┐     ┌─────────────┐
                     │   Redis     │◀───▶│  Backend    │
                     │  (Cache)    │     │  (FastAPI)  │
                     └─────────────┘     └─────────────┘
```

## Technology Choices Rationale

| Layer | Choice | Reason |
|-------|--------|--------|
| Frontend Framework | React 18 | Mature ecosystem, TypeScript support |
| Build Tool | Vite | Fast HMR, optimized builds |
| Styling | Tailwind CSS | Utility-first, consistent design system |
| State (Server) | TanStack Query | Caching, deduplication, mutations |
| Routing | React Router 6 | Standard, nested routes |
| Backend Framework | FastAPI | Async, auto-docs, type safety |
| ORM | SQLAlchemy 2.0 | Mature, async support, flexible |
| Migrations | Alembic | Standard, version control |
| Database | PostgreSQL | Reliable, JSON support, extensions |
| Container | Docker | Consistent environments |

## Folder Responsibilities

### Frontend
```
src/
├── app/           # App providers, routing setup
├── components/    # Shared UI primitives
├── features/      # Domain features (not yet used — pages are self-contained)
├── layouts/       # Page layouts
├── pages/         # Route components
├── hooks/         # Custom hooks
├── lib/           # Utilities, API client
├── types/         # TypeScript types
├── context/       # React Context (Auth)
└── assets/        # Images, fonts
```

### Backend
```
app/
├── api/           # FastAPI routers
├── core/          # Config, security, permissions
├── db/            # Database session
├── models/        # SQLAlchemy models
├── schemas/       # Pydantic schemas
├── services/      # Business logic
├── repositories/  # Data access (not yet separate — logic in services)
├── main.py        # App entry point
└── scripts/       # CLI utilities (create_admin, reset_admin_password)
```

## Future Extensibility

- **Microservices**: Modular structure allows service extraction
- **Event-Driven**: Service layer can publish domain events
- **Multi-tenancy**: Organization model can be added
- **Real-time**: WebSocket support can be added to FastAPI
- **Caching**: Redis integration for dashboard aggregates
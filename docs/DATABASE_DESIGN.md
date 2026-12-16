# Database Design

## Overview

PostgreSQL database schema for EWENT MobilityOS. Uses UUID primary keys, timestamps with timezone, and follows naming conventions. All tables managed via Alembic migrations.

## Entity Relationship Diagram (Actual)

```
┌─────────────┐       ┌─────────────┐       ┌─────────────────┐
│  vehicles   │       │   rentals   │       │ maintenance_rec │
├─────────────┤       ├─────────────┤       ├─────────────────┤
│ id (PK)     │       │ id (PK)     │       │ id (PK)         │
│ code (UK)   │       │ code (UK)   │       │ code (UK)       │
│ license_plate(UK)     │ booking_ref(UK)          │ vehicle_id (FK) │
│ model       │◀──────│ vehicle_id  │       │ type            │
│ status      │       │ customer_id │       │ status          │
│ hub         │       │ plan        │       │ scheduled_date  │
│ battery     │       │ status      │       │ completed_date  │
│ last_insp   │       │ dates       │       │ cost            │
│ next_svc    │       │ total_amt   │       │ description     │
│ total_km    │       │ payment_sts │       │ technician      │
│ created_at  │       │ locations   │       │ hub             │
│ updated_at  │       │ created_at  │       │ created_at      │
└─────────────┘       │ updated_at  │       │ updated_at      │
       ▲              └──────┬──────┘       └─────────────────┘
       │                     │
       │              ┌──────┴──────┐
       │              │  customers  │
       │              ├─────────────┤
       │              │ id (PK)     │
       │              │ code (UK)   │
       │              │ email (UK)  │
       │              │ name        │
       │              │ phone       │
       │              │ status      │
       │              │ license_num │
       │              │ address     │
       │              │ joined_date │
       │              │ created_at  │
       │              │ updated_at  │
       │              └─────────────┘
       │
┌──────┴──────┐       ┌─────────────┐       ┌─────────────┐
│    users    │       │ refresh_ses │       │   hubs      │
├─────────────┤       ├─────────────┤       │ (no table - │
│ id (PK)     │       │ id (PK)     │       │  enum in    │
│ email (UK)  │       │ user_id(FK) │       │  app code)  │
│ full_name   │       │ token_hash  │       └─────────────┘
│ password_hash       │ expires_at  │
│ role        │       │ revoked_at  │
│ is_active   │       │ created_at  │
│ last_login  │       │ updated_at  │
│ created_at  │       └─────────────┘
│ updated_at  │
└─────────────┘
```

## Core Tables (Applied via Migrations)

### users (authentication) — `b6e9762d4bd4`
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(100),
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'operator',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX ix_users_email ON users(email);
```

**Roles**: `admin`, `fleet_manager`, `operations_staff`, `maintenance_staff`, `viewer`

### refresh_sessions (authentication) — `c1f2a3b4d5e6`
```sql
CREATE TABLE refresh_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL UNIQUE,  -- SHA-256 hex
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX ix_refresh_sessions_user_id ON refresh_sessions(user_id);
CREATE INDEX ix_refresh_sessions_token_hash ON refresh_sessions(token_hash);
CREATE INDEX ix_refresh_sessions_expires_at ON refresh_sessions(expires_at);
```

### customers — `e55d1c649c51`
```sql
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(40) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    license_number VARCHAR(80) NOT NULL,
    address VARCHAR(500) NOT NULL,
    joined_date DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX ix_customers_code ON customers(code);
CREATE INDEX ix_customers_email ON customers(email);
CREATE INDEX ix_customers_status ON customers(status);
```

**Status Enum**: `active`, `inactive`, `blocked`

### vehicles — `e55d1c649c51`
```sql
CREATE TABLE vehicles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(20) NOT NULL UNIQUE,
    model VARCHAR(50) NOT NULL,
    license_plate VARCHAR(50) NOT NULL UNIQUE,
    status VARCHAR(20) NOT NULL DEFAULT 'available',
    hub VARCHAR(120) NOT NULL,
    battery_level INTEGER NOT NULL DEFAULT 100,
    last_inspection DATE NOT NULL,
    next_service_date DATE NOT NULL,
    total_km INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX ix_vehicles_code ON vehicles(code);
CREATE INDEX ix_vehicles_license_plate ON vehicles(license_plate);
CREATE INDEX ix_vehicles_hub ON vehicles(hub);
CREATE INDEX ix_vehicles_status ON vehicles(status);
```

**Status Enum**: `available`, `rented`, `maintenance`, `offline`
**Models**: `Maki`, `Lightning`, `Marium`
**Hubs**: `Salt Lake Sector V`, `New Town`, `Rajarhat`, `Dum Dum`, `Esplanade`

### rentals — `e55d1c649c51`
```sql
CREATE TABLE rentals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(20) NOT NULL UNIQUE,
    booking_reference VARCHAR(40) NOT NULL UNIQUE,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
    plan VARCHAR(20) NOT NULL DEFAULT 'weekly',
    status VARCHAR(20) NOT NULL DEFAULT 'upcoming',
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    actual_return_date DATE,
    total_amount INTEGER NOT NULL,
    payment_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    pickup_location VARCHAR(120) NOT NULL,
    return_location VARCHAR(120) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX ix_rentals_code ON rentals(code);
CREATE INDEX ix_rentals_booking_reference ON rentals(booking_reference);
CREATE INDEX ix_rentals_customer_id ON rentals(customer_id);
CREATE INDEX ix_rentals_vehicle_id ON rentals(vehicle_id);
CREATE INDEX ix_rentals_status ON rentals(status);
CREATE INDEX ix_rentals_start_date ON rentals(start_date);
CREATE INDEX ix_rentals_end_date ON rentals(end_date);
CREATE INDEX ix_rentals_payment_status ON rentals(payment_status);
```

**Plan Enum**: `hourly`, `daily`, `weekly`, `monthly`
**Status Enum**: `active`, `upcoming`, `completed`, `overdue`
**Payment Status Enum**: `paid`, `pending`, `failed`, `refunded`

### maintenance_records — `e55d1c649c51`
```sql
CREATE TABLE maintenance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(20) NOT NULL UNIQUE,
    vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
    type VARCHAR(40) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'scheduled',
    scheduled_date DATE NOT NULL,
    completed_date DATE,
    cost INTEGER NOT NULL DEFAULT 0,
    description TEXT NOT NULL,
    technician VARCHAR(120) NOT NULL,
    hub VARCHAR(120) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX ix_maintenance_records_code ON maintenance_records(code);
CREATE INDEX ix_maintenance_records_vehicle_id ON maintenance_records(vehicle_id);
CREATE INDEX ix_maintenance_records_status ON maintenance_records(status);
CREATE INDEX ix_maintenance_records_scheduled_date ON maintenance_records(scheduled_date);
CREATE INDEX ix_maintenance_records_hub ON maintenance_records(hub);
```

**Type Enum**: `battery_inspection`, `brake_inspection`, `tyre_inspection`, `electrical_inspection`, `general_servicing`, `safety_inspection`
**Status Enum**: `scheduled`, `in_progress`, `completed`, `overdue`

## Enums (Check Constraints via SQLAlchemy native_enum=False)

### Vehicle Status
- `available` — Ready for rental
- `rented` — Currently on rental
- `maintenance` — In maintenance
- `offline` — Not in service

### Rental Status
- `upcoming` — Booked, not yet started
- `active` — Currently on rental
- `completed` — Returned successfully
- `overdue` — Past end date, not returned

### Payment Status
- `paid` — Payment received
- `pending` — Awaiting payment
- `failed` — Payment failed
- `refunded` — Refunded

### Rental Plan
- `hourly` — Hourly rate
- `daily` — Daily rate
- `weekly` — Weekly rate (website reference price × 1)
- `monthly` — Monthly rate (website reference price × 4)

### Customer Status
- `active` — Active customer
- `inactive` — Inactive
- `blocked` — Blocked from new rentals

### Maintenance Type
- `battery_inspection`
- `brake_inspection`
- `tyre_inspection`
- `electrical_inspection`
- `general_servicing`
- `safety_inspection`

### Maintenance Status
- `scheduled` — Planned
- `in_progress` — Currently being serviced
- `completed` — Done
- `overdue` — Past scheduled date

### User Role
- `admin` — Full system access
- `fleet_manager` — Fleet, vehicle status, fleet analytics, view rentals/maintenance
- `operations_staff` — Rental and customer operations, view fleet
- `maintenance_staff` — Maintenance records, view vehicle information
- `viewer` — Read-only access to permitted operational data

## Triggers

### Updated At Trigger
```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Applied to all tables with updated_at
CREATE TRIGGER update_vehicles_updated_at BEFORE UPDATE ON vehicles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
-- Repeated for: customers, rentals, maintenance_records, users, refresh_sessions
```

## Indexes Strategy

1. **Primary Keys**: UUID with default `gen_random_uuid()`
2. **Foreign Keys**: Indexed for join performance (`customer_id`, `vehicle_id`, `user_id`)
3. **Business Codes**: Unique indexes (`code`, `license_plate`, `email`, `booking_reference`)
4. **Status Columns**: Indexed for filtering (`status` on all operational tables)
5. **Date Columns**: Indexed for range queries (`start_date`, `end_date`, `scheduled_date`, `last_inspection`)
6. **Hub/Location**: Indexed for geographic queries (`hub` on vehicles, maintenance_records)

## Migration History

| Revision | Date | Description |
|----------|------|-------------|
| `2a6e769d46b6` | 2026-12-14 | Initial migration (baseline) |
| `b6e9762d4bd4` | 2026-12-16 | Add users table for authentication |
| `c1f2a3b4d5e6` | 2026-12-16 | Add refresh_sessions table |
| `e55d1c649c51` | 2026-12-16 | Add operational modules (customers, vehicles, rentals, maintenance_records) |

Run migrations:
```powershell
cd backend
.\.venv\Scripts\python.exe -m alembic upgrade head
```

Create new migration:
```powershell
alembic revision --autogenerate -m "description"
```

## Seed Data (Development)

The application includes a deterministic seed service (`app/services/seed.py`) that runs on startup when `SEED_DEMO_DATA=true` (default) and tables are empty.

### Seed Counts
- **150 vehicles** — Distributed across 3 models, 5 hubs, 4 statuses
- **40 customers** — Bengali names, synthetic Kolkata addresses
- **~100 rentals** — Mix of active, upcoming, completed, overdue
- **85 maintenance records** — Mix of scheduled, in_progress, completed, overdue

### Seed Determinism
- All data generated from fixed algorithms using index-based patterns
- Same seed data produced on every fresh database
- Asia/Kolkata timezone used for all dates
- INR currency (stored as integer paise)

### Pricing Reference
Weekly reference prices (from E-Went website, illustrative only):
- `Maki`: ₹1,260/week
- `Lightning`: ₹1,680/week
- `Marium`: ₹1,575/week

Monthly = weekly × 4; Daily = weekly / 7; Hourly = daily / 24

## Backup & Recovery

- **Development**: No backup needed (ephemeral, deterministic seed)
- **Production**: Daily logical backups (`pg_dump`)
- **Point-in-time**: WAL archiving for PITR

## Performance Considerations

- **Connection Pooling**: PgBouncer for production
- **Read Replicas**: For analytics queries (future)
- **Partitioning**: By date for large tables (rentals, maintenance_records) (future)
- **Materialized Views**: For dashboard aggregates (future)
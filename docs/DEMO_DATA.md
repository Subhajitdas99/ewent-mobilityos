# Synthetic Demo Data Architecture

## Overview

EWENT MobilityOS uses **deterministic synthetic data** for all operational demonstrations. This document describes the data generation architecture, seed behavior, configuration, and important disclaimers.

**Key Principle**: All operational data (vehicles, customers, rentals, maintenance, dashboard metrics) is synthetic. No real E-Went data is used. The platform is not connected to any external systems.

## Seed Service

### Location
- Backend: `backend/app/services/seed.py` → `seed_demo_operations()`
- Triggered automatically on application startup via `app/main.py` lifespan

### Configuration
```env
# In .env or backend/.env
SEED_DEMO_DATA=true  # Default: true
```

Set `SEED_DEMO_DATA=false` to disable automatic seeding.

### Execution Logic
```python
# Only seeds when ALL operational tables are empty
async def seed_demo_operations(db: AsyncSession) -> bool:
    existing = 0
    for entity_model in (Vehicle, Customer, Rental, MaintenanceRecord):
        result = await db.execute(select(func.count()).select_from(entity_model))
        existing += int(result.scalar() or 0)
    if existing > 0:
        return False  # Skip if any data exists
    # ... generate and insert data
    return True
```

**Implication**: Seed runs exactly once per fresh database. Subsequent restarts skip seeding.

## Data Generation

### Deterministic Algorithms
All data generated from fixed algorithms using index-based patterns. Same seed data produced on every fresh database.

### Counts
| Entity | Count | Description |
|--------|-------|-------------|
| Vehicles | 150 | 3 models × 5 hubs × status distribution |
| Customers | 40 | Bengali names, synthetic Kolkata addresses |
| Rentals | ~100 | Mix of active, upcoming, completed, overdue |
| Maintenance | 85 | Mix of scheduled, in_progress, completed, overdue |

### Vehicles (150)
```python
# Models (cycling)
MODELS = ["Maki", "Lightning", "Marium"]

# Hubs (cycling)
HUBS = [
    "Salt Lake Sector V", "New Town", "Rajarhat", "Dum Dum", "Esplanade"
]

# Status pattern (12-vehicle cycle)
pattern = [
    AVAILABLE, AVAILABLE, RENTED, AVAILABLE,
    MAINTENANCE, AVAILABLE, RENTED, AVAILABLE,
    AVAILABLE, AVAILABLE, OFFLINE, ...
]

# Battery levels by status
MAINTENANCE: 20-65%
RENTED: 45-95%
OTHER: 55-100%

# Business codes: VLT-0001 through VLT-0150
# License plates: WB-DMO-{hub_code}-{index}
```

### Customers (40)
```python
# Bengali first/last names (synthetic)
first_names = ["Aarav", "Ananya", "Sourav", "Priya", ...]
last_names = ["Bose", "Chatterjee", "Das", "Dutta", ...]

# Status distribution
BLOCKED: every 13th (index % 13 == 0)
INACTIVE: every 7th (index % 7 == 0)
ACTIVE: remainder

# Business codes: CUS-0001 through CUS-0040
# Emails: {first}.{last}{index}@example.com
# Phones: +91 90000 {index:05d}
# Addresses: {number} {area}, Kolkata
```

### Rentals (~100)
```python
# Sources:
1. Active rentals for RENTED vehicles (24)
2. Overdue rentals for RENTED vehicles (6)
3. Upcoming rentals for AVAILABLE vehicles (8)
4. Historical completed rentals (60)

# Plans: WEEKLY (even index), MONTHLY (odd index)
# Duration: WEEKLY=7 days, MONTHLY=30 days
# Pricing: model weekly ref × (4 if monthly else 1)

# Payment status: mostly PAID, some PENDING, few FAILED/REFUNDED
# Business codes: RNT-XXXX, Booking refs: BKG-DEMO-XXXX
```

### Maintenance Records (85)
```python
# Sources:
1. Records for MAINTENANCE vehicles (in_progress/overdue)
2. Historical completed (65 records, alternating)
3. Future scheduled (remaining)

# Types cycling: battery, brake, tyre, electrical, general, safety
# Costs: 350-2350 INR (deterministic variation)
# Technicians: 10 names cycling
# Business codes: MNT-XXXX
```

## Dashboard Analytics Source

The dashboard (`/api/v1/dashboard/overview`) computes **all metrics from the seeded database** via `app/services/dashboard.py`:

### KPIs (Computed from DB)
- `totalVehicles`: `COUNT(vehicles)`
- `availableVehicles`: `COUNT WHERE status=available`
- `rentedVehicles`: `COUNT WHERE status=rented`
- `maintenanceVehicles`: `COUNT WHERE status=maintenance`
- `activeRentals`: `COUNT WHERE rentals.status=active`
- `monthlyRevenue`: `SUM(rentals.total_amount) WHERE status=completed AND end_date in current month`
- `utilizationRate`: `rented / total * 100`
- `avgRentalDuration`: `AVG(end_date - start_date)` across all rentals
- `activeDemoLocations`: `COUNT(DISTINCT hubs)`
- `maintenanceDue`: `COUNT WHERE maintenance.status=overdue`

### Charts (Computed from DB)
- **Revenue Chart**: 12 months, grouped by `start_date` month
- **Utilization Chart**: 12 months, estimated rented vehicles per month
- **Status Distribution**: Current vehicle status counts
- **Model Distribution**: Current model counts + weekly reference prices
- **Hub Performance**: Per-hub vehicle counts, active rentals, revenue, utilization
- **Rental Plan Distribution**: Count by plan across all rentals
- **Maintenance Trends**: 6 months by scheduled_date month
- **Rental Duration Trend**: 12 months average duration

### Activity Feed (Generated from recent DB records)
- Rental started (most recent active)
- Vehicle returned (most recent completed)
- Maintenance completed (most recent completed)
- New customer (most recent customer)
- Payment received (most recent paid)
- Maintenance due (oldest overdue)

## Frontend Demo Data (Legacy)

### Location
`frontend/src/lib/demo-data.ts` — **kept for reference only**

### Purpose
Originally provided synthetic data before backend APIs existed. Now **unused for operational pages** (all pages use TanStack Query hooks calling real APIs).

### Still Referenced By
- `AnalyticsPage.tsx` — imports `DEMO_NOTICE`, `PRICING_NOTICE`, `MODEL_WEEKLY_REFERENCE`, `HUB_DEFINITIONS` for UI constants
- `FleetPage.tsx` — imports `MODEL_WEEKLY_REFERENCE`, `HUB_DEFINITIONS` for reference pricing display
- `RentalsPage.tsx` — imports `MODEL_WEEKLY_REFERENCE`, `PRICING_NOTICE`, `HUB_DEFINITIONS`
- `MaintenancePage.tsx` — imports `MAINTENANCE_TYPES`, `MAINTENANCE_LABELS`, `TECHNICIANS` for form options

**Note**: These are static constants, not generated data. The actual data comes from API responses.

## Pricing Disclaimer

### Weekly Reference Prices
| Model | Weekly (INR) | Source |
|-------|--------------|--------|
| Maki | 1,260 | E-Went website reference |
| Lightning | 1,680 | E-Went website reference |
| Marium | 1,575 | E-Went website reference |

### Calculation
- Monthly = Weekly × 4
- Daily = Weekly ÷ 7
- Hourly = Daily ÷ 24

### Disclaimer (Displayed in UI)
> "Weekly prices are publicly listed website reference prices, not verified internal tariffs. Monthly amounts and maintenance costs are illustrative synthetic demo pricing."

Shown via `DemoNotice` component with `showPricingNotice={true}` on relevant pages.

## Data Disclaimer (Displayed on All Pages)

> "Independent Prototype — All operational records, customers, vehicles, locations and performance metrics are synthetic demonstration data. This platform is not affiliated with or connected to E-Went's internal systems."

Implemented in `DemoNotice` component, rendered on every page.

## Timezone & Currency

- **Timezone**: Asia/Kolkata (IST, UTC+5:30) — all business dates
- **Currency**: INR (Indian Rupee) — stored as integer paise, displayed with `formatCurrency()` / `formatCurrencyCompact()`
- **Date Format**: DD MMM YYYY (e.g., "16 Dec 2026")

## Known Limitations

| Limitation | Details |
|------------|---------|
| **Not real data** | All records are synthetic, generated algorithmically |
| **No external sync** | Not connected to GPS, IoT, payment, email, SMS systems |
| **Static seed** | Same data every fresh DB; no data evolution over time |
| **No multi-tenant** | Single organization demo |
| **Rental duration chart** | Computed from seeded data only; not real-time |
| **Fleet age chart** | Hardcoded in AnalyticsPage (no backend equivalent) |
| **Export button** | UI placeholder, non-functional |
| **Settings page** | Placeholder, no integrations configured |

## Verification

### Backend Tests (42 passing)
- Auth flow (login, refresh, logout, RBAC)
- CRUD operations for all entities
- Business logic (overlap detection, status transitions, pricing)
- Dashboard overview computation

### Frontend Tests (22 passing)
- Auth context
- ProtectedRoute behavior
- Sidebar navigation by role
- Login form validation
- API client

### Type/Lint Checks
- `npm run typecheck` — passes
- `npm run lint` — passes
- `npx tsc -b` — passes

## Disabling Seed

To start with empty database:
```env
SEED_DEMO_DATA=false
```

Then use API endpoints to create data manually, or run seed via script:
```python
# backend/scripts/seed.py (if created)
from app.services.seed import seed_demo_operations
```

## Regenerating Data

To force re-seed:
1. Drop all tables: `alembic downgrade base` (destructive)
2. Or manually truncate: `TRUNCATE vehicles, customers, rentals, maintenance_records CASCADE;`
3. Restart backend (triggers seed on empty tables)

**Warning**: Downgrading destroys auth data (users, refresh_sessions) too.
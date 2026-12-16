# API Conventions

## Base URL

```
Development: http://localhost:8002/api/v1
Production:  https://api.ewent-mobilityos.example/api/v1
```

## Versioning

- URL-based versioning: `/api/v1/`, `/api/v2/`
- Header-based: `Accept: application/vnd.ewent.v1+json` (future)
- Deprecation: 6-month notice, `Deprecation` header

## HTTP Methods

| Method | Purpose | Idempotent |
|--------|---------|------------|
| GET | Retrieve resource(s) | Yes |
| POST | Create resource | No |
| PUT | Full update | Yes |
| PATCH | Partial update | Yes |
| DELETE | Remove resource | Yes |

## Status Codes

### Success
- `200 OK` - Successful GET, PUT, PATCH
- `201 Created` - Successful POST
- `204 No Content` - Successful DELETE

### Client Errors
- `400 Bad Request` - Invalid request body/params
- `401 Unauthorized` - Missing/invalid auth
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource doesn't exist
- `409 Conflict` - Resource conflict (e.g., duplicate)
- `422 Unprocessable Entity` - Validation errors
- `429 Too Many Requests` - Rate limited (not implemented)

### Server Errors
- `500 Internal Server Error` - Unexpected error
- `503 Service Unavailable` - Temporary unavailable

## Request Format

### Headers
```
Content-Type: application/json
Accept: application/json
Authorization: Bearer <token>
```

### Query Parameters
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 100, max: 500)
- `search` - Full-text search across relevant fields
- `status` - Filter by status enum value
- `model` - Filter by vehicle model (vehicles)
- `hub` - Filter by hub/location
- `plan` - Filter by rental plan (rentals)
- `payment_status` - Filter by payment status (rentals)
- `customer_id` - Filter by customer UUID (rentals)
- `vehicle_id` - Filter by vehicle UUID (rentals, maintenance)
- `type` - Filter by maintenance type (maintenance)

Example:
```
GET /api/v1/vehicles?page=1&page_size=20&search=maki&status=available&hub=Salt%20Lake%20Sector%20V
```

### Request Body
```json
{
  "field": "value",
  "nested": {
    "field": "value"
  }
}
```

Field names use camelCase (Pydantic `alias_generator=to_camel`).

## Response Format

### Success Response (Single Resource)
```json
{
  "id": "uuid",
  "code": "VLT-0001",
  "model": "Maki",
  "licensePlate": "WB-DMO-SV-0001",
  "status": "available",
  "hub": "Salt Lake Sector V",
  "batteryLevel": 85,
  "lastInspection": "2026-10-15",
  "nextServiceDate": "2027-01-13",
  "totalKm": 5200,
  "rentalStatus": "none",
  "maintenanceStatus": "none",
  "assignedRentalId": null,
  "createdAt": "2026-12-01T10:30:00Z",
  "updatedAt": "2026-12-01T10:30:00Z"
}
```

### Success Response (Collection)
```json
{
  "vehicles": [
    { "id": "uuid", "code": "VLT-0001", ... },
    { "id": "uuid", "code": "VLT-0002", ... }
  ],
  "total": 150,
  "page": 1,
  "pageSize": 100
}
```

Collection keys match the resource: `vehicles`, `rentals`, `customers`, `maintenance`.

### Error Response
```json
{
  "detail": "Request validation failed"
}
```

FastAPI validation errors return 422 with standard format.

## Pagination

Offset-based pagination:
- Request: `page=1&page_size=20`
- Response includes `total`, `page`, `pageSize`
- Max `page_size`: 500

Cursor-based pagination not implemented.

## Filtering

| Operator | Syntax | Example |
|----------|--------|---------|
| Equals | `status=available` | `?status=available` |
| Search | `search=term` | `?search=maki` |
| Enum filter | `plan=weekly` | `?plan=weekly` |

Multiple filters combine with AND logic.

## Sorting

Default sorting by business code ascending (e.g., `code` for vehicles, `bookingReference` for rentals).
Custom sorting not implemented.

## Date Format

- Request/Response: ISO 8601 date (`YYYY-MM-DD`) for date fields
- DateTime: ISO 8601 with timezone (`2026-12-16T10:30:00Z`)
- Timezone: Asia/Kolkata for business dates; UTC stored in database

## UUID Format

- Standard: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`
- In URLs: No encoding needed

## CORS

Configured via `CORS_ORIGINS` environment variable.

Development:
```
CORS_ORIGINS=["http://localhost:5174"]
```

## Authentication

### JWT Bearer Token
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

### Token Payload
```json
{
  "sub": "user-uuid",
  "email": "user@example.com",
  "role": "operator",
  "exp": 1705312800,
  "iat": 1705226400
}
```

### Refresh Token
- Delivered as HttpOnly cookie: `ewent_refresh_token`
- `SameSite=Lax`, `Secure` configurable via `COOKIE_SECURE`
- Rotates on every use; reuse detection revokes all sessions

## Endpoints

### Auth
```
POST   /api/v1/auth/login          # Login (returns access token, sets refresh cookie)
POST   /api/v1/auth/refresh        # Refresh access token (uses HttpOnly cookie)
POST   /api/v1/auth/logout         # Revoke refresh session, clear cookie
GET    /api/v1/auth/me             # Get current user (requires Bearer token)
```

### Users (admin only)
```
GET    /api/v1/users               # List users (paginated, filtered)
POST   /api/v1/users               # Create user
GET    /api/v1/users/{id}          # Get user
PATCH  /api/v1/users/{id}          # Update user
PATCH  /api/v1/users/{id}/status   # Toggle user active status
```

### Vehicles
```
GET    /api/v1/vehicles            # List vehicles (paginated, filtered)
POST   /api/v1/vehicles            # Create vehicle (requires fleet:manage)
GET    /api/v1/vehicles/{id}       # Get vehicle
PATCH  /api/v1/vehicles/{id}       # Update vehicle (requires fleet:manage)
```

#### Vehicle Query Parameters
| Param | Type | Description |
|-------|------|-------------|
| page | int | Page number (default: 1) |
| page_size | int | Items per page (default: 100, max: 500) |
| search | string | Search code, model, license plate |
| status | enum | available, rented, maintenance, offline |
| model | string | Maki, Lightning, Marium |
| hub | string | Hub name |

### Rentals
```
GET    /api/v1/rentals             # List rentals (paginated, filtered)
POST   /api/v1/rentals             # Create rental (requires rentals:manage)
GET    /api/v1/rentals/{id}        # Get rental
POST   /api/v1/rentals/{id}/start  # Start rental (UPCOMING → ACTIVE)
POST   /api/v1/rentals/{id}/return # Return rental (ACTIVE/OVERDUE → COMPLETED)
```

#### Rental Query Parameters
| Param | Type | Description |
|-------|------|-------------|
| page | int | Page number (default: 1) |
| page_size | int | Items per page (default: 100, max: 500) |
| search | string | Search booking ref, code, customer, vehicle |
| status | enum | active, upcoming, completed, overdue |
| plan | enum | hourly, daily, weekly, monthly |
| payment_status | enum | paid, pending, failed, refunded |
| hub | string | Pickup location |
| customer_id | uuid | Customer UUID |
| vehicle_id | uuid | Vehicle UUID |

### Customers
```
GET    /api/v1/customers           # List customers (paginated, filtered)
POST   /api/v1/customers           # Create customer (requires customers:manage)
GET    /api/v1/customers/{id}      # Get customer
PATCH  /api/v1/customers/{id}      # Update customer (requires customers:manage)
```

#### Customer Query Parameters
| Param | Type | Description |
|-------|------|-------------|
| page | int | Page number (default: 1) |
| page_size | int | Items per page (default: 100, max: 500) |
| search | string | Search code, name, email, phone |
| status | enum | active, inactive, blocked |

### Maintenance
```
GET    /api/v1/maintenance         # List maintenance (paginated, filtered)
POST   /api/v1/maintenance         # Create maintenance (requires maintenance:manage)
GET    /api/v1/maintenance/{id}    # Get maintenance record
POST   /api/v1/maintenance/{id}/start    # Start maintenance (SCHEDULED/OVERDUE → IN_PROGRESS)
POST   /api/v1/maintenance/{id}/complete # Complete maintenance (IN_PROGRESS/OVERDUE → COMPLETED)
```

#### Maintenance Query Parameters
| Param | Type | Description |
|-------|------|-------------|
| page | int | Page number (default: 1) |
| page_size | int | Items per page (default: 100, max: 500) |
| search | string | Search code, description, vehicle |
| status | enum | scheduled, in_progress, completed, overdue |
| type | enum | battery_inspection, brake_inspection, etc. |
| hub | string | Hub name |
| vehicle_id | uuid | Vehicle UUID |

### Dashboard
```
GET    /api/v1/dashboard/overview  # Comprehensive dashboard data (requires dashboard:view)
```

#### Dashboard Overview Response
```json
{
  "kpis": {
    "totalVehicles": 150,
    "availableVehicles": 95,
    "rentedVehicles": 35,
    "maintenanceVehicles": 12,
    "activeRentals": 28,
    "monthlyRevenue": 1250000,
    "utilizationRate": 65,
    "avgRentalDuration": 7,
    "activeDemoLocations": 5,
    "maintenanceDue": 3
  },
  "revenueChart": [
    { "month": "Jan", "revenue": 980000, "rentals": 42 },
    ...
  ],
  "utilizationChart": [
    { "date": "2026-01", "utilization": 62, "available": 98, "rented": 52 },
    ...
  ],
  "statusDistribution": [
    { "status": "Available", "count": 95, "color": "#22c55e" },
    { "status": "Rented", "count": 35, "color": "#3b82f6" },
    { "status": "Maintenance", "count": 12, "color": "#f59e0b" },
    { "status": "Offline", "count": 8, "color": "#6b7280" }
  ],
  "modelDistribution": [
    { "model": "Maki", "count": 50, "weeklyReferencePrice": 1260, "color": "#3b82f6" },
    { "model": "Lightning", "count": 50, "weeklyReferencePrice": 1680, "color": "#22c55e" },
    { "model": "Marium", "count": 50, "weeklyReferencePrice": 1575, "color": "#f59e0b" }
  ],
  "hubPerformance": [
    { "hub": "Salt Lake Sector V", "vehicles": 30, "rentals": 8, "revenue": 320000, "utilization": 68 },
    ...
  ],
  "rentalPlanDistribution": [
    { "plan": "Weekly", "count": 65, "percentage": 55, "color": "#3b82f6" },
    { "plan": "Monthly", "count": 35, "percentage": 30, "color": "#f59e0b" },
    { "plan": "Daily", "count": 12, "percentage": 10, "color": "#22c55e" },
    { "plan": "Hourly", "count": 8, "percentage": 5, "color": "#14b8a6" }
  ],
  "maintenanceTrends": [
    { "month": "Jul", "completed": 12, "scheduled": 8, "inProgress": 3, "overdue": 2, "cost": 45000 },
    ...
  ],
  "rentalDurationTrend": [
    { "month": "Jan", "duration": 7.2 },
    ...
  ],
  "recentActivity": [
    { "id": 1, "type": "rental_started", "message": "Rental BKG-DEMO-0001 started...", "time": "2 min ago", "status": "info" },
    ...
  ],
  "upcomingReturns": [
    { "id": "uuid", "code": "RNT-0001", ..., "hoursUntilReturn": 24 },
    ...
  ],
  "maintenanceAlerts": [
    { "id": "uuid", "code": "MNT-0001", ..., "urgency": "high" },
    ...
  ]
}
```

### Health
```
GET    /api/v1/health/health       # Health check
```

Response:
```json
{
  "status": "ok",
  "version": "0.1.0"
}
```

## OpenAPI Documentation

Available at:
- Swagger UI: `/api/v1/docs`
- ReDoc: `/api/v1/redoc`
- OpenAPI JSON: `/api/v1/openapi.json`

## Testing

Use the health endpoint to verify API availability:
```
GET /api/v1/health/health
```

Run backend tests:
```powershell
cd backend
pytest -v
```

Run frontend tests:
```powershell
cd frontend
npm test
```
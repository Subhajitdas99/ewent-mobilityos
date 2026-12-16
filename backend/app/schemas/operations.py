from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

from app.models.operations import (
    CustomerStatus,
    MaintenanceStatus,
    MaintenanceType,
    PaymentStatus,
    RentalPlan,
    RentalStatus,
    VehicleStatus,
)
from app.schemas.base import EmailAddress


class OperationsSchema(BaseModel):
    model_config = ConfigDict(
        from_attributes=True,
        populate_by_name=True,
        alias_generator=to_camel,
        use_enum_values=True,
    )


class VehicleCreate(OperationsSchema):
    model: str = Field(min_length=1, max_length=50)
    license_plate: str = Field(min_length=3, max_length=50)
    status: VehicleStatus = VehicleStatus.AVAILABLE
    hub: str = Field(min_length=1, max_length=120)
    battery_level: int = Field(default=100, ge=0, le=100)
    last_inspection: date
    total_km: int = Field(default=0, ge=0)


class VehicleUpdate(OperationsSchema):
    model: str | None = Field(default=None, min_length=1, max_length=50)
    license_plate: str | None = Field(default=None, min_length=3, max_length=50)
    status: VehicleStatus | None = None
    hub: str | None = Field(default=None, min_length=1, max_length=120)
    battery_level: int | None = Field(default=None, ge=0, le=100)
    last_inspection: date | None = None
    next_service_date: date | None = None
    total_km: int | None = Field(default=None, ge=0)


class VehicleResponse(OperationsSchema):
    id: UUID
    code: str
    model: str
    license_plate: str
    status: VehicleStatus
    hub: str
    battery_level: int
    last_inspection: date
    next_service_date: date
    total_km: int
    rental_status: str = "none"
    maintenance_status: str = "none"
    assigned_rental_id: str | None = None
    created_at: datetime
    updated_at: datetime


class VehicleListResponse(OperationsSchema):
    vehicles: list[VehicleResponse]
    total: int
    page: int
    page_size: int


class CustomerCreate(OperationsSchema):
    name: str = Field(min_length=1, max_length=255)
    email: EmailAddress
    phone: str = Field(min_length=5, max_length=40)
    status: CustomerStatus = CustomerStatus.ACTIVE
    license_number: str = Field(min_length=3, max_length=80)
    address: str = Field(min_length=3, max_length=500)
    joined_date: date | None = None


class CustomerUpdate(OperationsSchema):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    email: EmailAddress | None = None
    phone: str | None = Field(default=None, min_length=5, max_length=40)
    status: CustomerStatus | None = None
    license_number: str | None = Field(default=None, min_length=3, max_length=80)
    address: str | None = Field(default=None, min_length=3, max_length=500)


class CustomerResponse(OperationsSchema):
    id: UUID
    code: str
    name: str
    email: str
    phone: str
    status: CustomerStatus
    total_rentals: int = 0
    total_spent: int = 0
    last_rental_date: date | None = None
    joined_date: date
    license_number: str
    address: str
    created_at: datetime
    updated_at: datetime


class CustomerListResponse(OperationsSchema):
    customers: list[CustomerResponse]
    total: int
    page: int
    page_size: int


class RentalCreate(OperationsSchema):
    customer_id: UUID
    vehicle_id: UUID
    plan: RentalPlan = RentalPlan.WEEKLY
    start_date: date
    end_date: date
    pickup_location: str | None = Field(default=None, max_length=120)
    return_location: str | None = Field(default=None, max_length=120)
    payment_status: PaymentStatus = PaymentStatus.PENDING


class RentalResponse(OperationsSchema):
    id: UUID
    code: str
    booking_reference: str
    customer_id: UUID
    customer_name: str
    customer_email: str
    vehicle_id: UUID
    vehicle_code: str
    vehicle_model: str
    plan: RentalPlan
    status: RentalStatus
    start_date: date
    end_date: date
    expected_return: date
    actual_return: date | None = None
    total_amount: int
    payment_status: PaymentStatus
    hub: str
    pickup_location: str
    return_location: str
    created_at: datetime
    updated_at: datetime


class RentalListResponse(OperationsSchema):
    rentals: list[RentalResponse]
    total: int
    page: int
    page_size: int


class MaintenanceCreate(OperationsSchema):
    vehicle_id: UUID
    type: MaintenanceType
    scheduled_date: date
    cost: int = Field(default=0, ge=0)
    description: str = Field(min_length=3, max_length=1000)
    technician: str = Field(min_length=1, max_length=120)


class MaintenanceResponse(OperationsSchema):
    id: UUID
    code: str
    vehicle_id: UUID
    vehicle_code: str
    vehicle_model: str
    type: MaintenanceType
    status: MaintenanceStatus
    scheduled_date: date
    completed_date: date | None = None
    cost: int
    description: str
    technician: str
    hub: str
    created_at: datetime
    updated_at: datetime


class MaintenanceListResponse(OperationsSchema):
    maintenance: list[MaintenanceResponse]
    total: int
    page: int
    page_size: int


class DashboardKPIs(OperationsSchema):
    total_vehicles: int
    available_vehicles: int
    rented_vehicles: int
    maintenance_vehicles: int
    active_rentals: int
    monthly_revenue: int
    utilization_rate: int
    avg_rental_duration: int
    active_demo_locations: int
    maintenance_due: int


class RevenuePoint(OperationsSchema):
    month: str
    revenue: int
    rentals: int


class UtilizationPoint(OperationsSchema):
    date: str
    utilization: int
    available: int
    rented: int


class StatusDistributionPoint(OperationsSchema):
    status: str
    count: int
    color: str


class ModelDistributionPoint(OperationsSchema):
    model: str
    count: int
    weekly_reference_price: int
    color: str


class HubPerformancePoint(OperationsSchema):
    hub: str
    vehicles: int
    rentals: int
    revenue: int
    utilization: int


class RentalPlanDistributionPoint(OperationsSchema):
    plan: str
    count: int
    percentage: int
    color: str


class MaintenanceTrendPoint(OperationsSchema):
    month: str
    completed: int
    scheduled: int
    in_progress: int
    overdue: int
    cost: int


class RentalDurationPoint(OperationsSchema):
    month: str
    duration: float


class ActivityItem(OperationsSchema):
    id: int
    type: str
    message: str
    time: str
    status: str


class UpcomingReturn(RentalResponse):
    hours_until_return: int


class MaintenanceAlert(MaintenanceResponse):
    urgency: str


class DashboardOverviewResponse(OperationsSchema):
    kpis: DashboardKPIs
    revenue_chart: list[RevenuePoint]
    utilization_chart: list[UtilizationPoint]
    status_distribution: list[StatusDistributionPoint]
    model_distribution: list[ModelDistributionPoint]
    hub_performance: list[HubPerformancePoint]
    rental_plan_distribution: list[RentalPlanDistributionPoint]
    maintenance_trends: list[MaintenanceTrendPoint]
    rental_duration_trend: list[RentalDurationPoint]
    recent_activity: list[ActivityItem]
    upcoming_returns: list[UpcomingReturn]
    maintenance_alerts: list[MaintenanceAlert]

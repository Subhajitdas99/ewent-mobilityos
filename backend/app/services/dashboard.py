from datetime import UTC, date, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.operations import (
    Customer,
    MaintenanceRecord,
    MaintenanceStatus,
    Rental,
    RentalPlan,
    RentalStatus,
    Vehicle,
    VehicleStatus,
)
from app.schemas.operations import (
    ActivityItem,
    DashboardKPIs,
    DashboardOverviewResponse,
    HubPerformancePoint,
    MaintenanceAlert,
    MaintenanceTrendPoint,
    ModelDistributionPoint,
    RentalDurationPoint,
    RentalPlanDistributionPoint,
    RevenuePoint,
    StatusDistributionPoint,
    UpcomingReturn,
    UtilizationPoint,
)
from app.services.operations import (
    HUB_NAMES,
    MODEL_WEEKLY_REFERENCE,
    maintenance_responses,
    refresh_overdue_statuses,
    rental_responses,
    today_kolkata,
)


def _month_key_offset(months_ago: int, today: date) -> str:
    month_index = today.year * 12 + (today.month - 1) - months_ago
    year, month_zero = divmod(month_index, 12)
    return f"{year:04d}-{month_zero + 1:02d}"


def _month_label(key: str) -> str:
    year, month = (int(part) for part in key.split("-"))
    return date(year, month, 1).strftime("%b")


def _month_start_end(key: str) -> tuple[date, date]:
    year, month = (int(part) for part in key.split("-"))
    start = date(year, month, 1)
    if month == 12:
        end = date(year + 1, 1, 1) - timedelta(days=1)
    else:
        end = date(year, month + 1, 1) - timedelta(days=1)
    return start, end


def _relative_time(value: datetime) -> str:
    now = datetime.now(UTC)
    if value.tzinfo is None:
        value = value.replace(tzinfo=UTC)
    delta = now - value
    minutes = max(0, int(delta.total_seconds() // 60))
    if minutes < 1:
        return "just now"
    if minutes < 60:
        return f"{minutes} min ago"
    hours = minutes // 60
    if hours < 24:
        return f"{hours} hour{'s' if hours != 1 else ''} ago"
    days = hours // 24
    return f"{days} day{'s' if days != 1 else ''} ago"


async def build_dashboard_overview(db: AsyncSession) -> DashboardOverviewResponse:
    await refresh_overdue_statuses(db)

    vehicles = list((await db.execute(select(Vehicle))).scalars().all())
    rentals = list((await db.execute(select(Rental))).scalars().all())
    maintenance = list((await db.execute(select(MaintenanceRecord))).scalars().all())
    customers = list((await db.execute(select(Customer))).scalars().all())

    today = today_kolkata()
    current_key = _month_key_offset(0, today)
    total_vehicles = len(vehicles)
    available_vehicles = sum(v.status == VehicleStatus.AVAILABLE for v in vehicles)
    rented_vehicles = sum(v.status == VehicleStatus.RENTED for v in vehicles)
    maintenance_vehicles = sum(v.status == VehicleStatus.MAINTENANCE for v in vehicles)
    active_rentals = sum(r.status == RentalStatus.ACTIVE for r in rentals)
    utilization_rate = (
        0 if total_vehicles == 0 else round((rented_vehicles / total_vehicles) * 100)
    )
    monthly_revenue = sum(
        r.total_amount
        for r in rentals
        if r.status == RentalStatus.COMPLETED
        and r.end_date.strftime("%Y-%m") == current_key
    )
    avg_rental_duration = (
        0
        if not rentals
        else round(
            sum((r.end_date - r.start_date).days for r in rentals) / len(rentals)
        )
    )
    active_locations = len(set(HUB_NAMES) | {v.hub for v in vehicles})
    maintenance_due = sum(m.status == MaintenanceStatus.OVERDUE for m in maintenance)

    kpis = DashboardKPIs(
        total_vehicles=total_vehicles,
        available_vehicles=available_vehicles,
        rented_vehicles=rented_vehicles,
        maintenance_vehicles=maintenance_vehicles,
        active_rentals=active_rentals,
        monthly_revenue=monthly_revenue,
        utilization_rate=utilization_rate,
        avg_rental_duration=avg_rental_duration,
        active_demo_locations=active_locations,
        maintenance_due=maintenance_due,
    )

    revenue_chart: list[RevenuePoint] = []
    utilization_chart: list[UtilizationPoint] = []
    for index in range(12):
        key = _month_key_offset(11 - index, today)
        month_rentals = [
            r
            for r in rentals
            if r.status != RentalStatus.UPCOMING and r.start_date.strftime("%Y-%m") == key
        ]
        revenue_chart.append(
            RevenuePoint(
                month=_month_label(key),
                revenue=sum(r.total_amount for r in month_rentals),
                rentals=len(month_rentals),
            )
        )

        if key == current_key:
            rented_count = rented_vehicles
        else:
            month_start, month_end = _month_start_end(key)
            rented_vehicle_ids = {
                r.vehicle_id
                for r in rentals
                if r.status != RentalStatus.UPCOMING
                and r.start_date <= month_end
                and r.end_date >= month_start
            }
            rented_count = min(total_vehicles, len(rented_vehicle_ids))
        utilization = (
            0 if total_vehicles == 0 else round((rented_count / total_vehicles) * 100)
        )
        unavailable_current = sum(
            v.status in (VehicleStatus.MAINTENANCE, VehicleStatus.OFFLINE) for v in vehicles
        )
        utilization_chart.append(
            UtilizationPoint(
                date=key,
                utilization=utilization,
                available=max(0, total_vehicles - rented_count - unavailable_current),
                rented=rented_count,
            )
        )

    status_distribution = [
        StatusDistributionPoint(
            status="Available",
            count=sum(v.status == VehicleStatus.AVAILABLE for v in vehicles),
            color="#22c55e",
        ),
        StatusDistributionPoint(
            status="Rented",
            count=sum(v.status == VehicleStatus.RENTED for v in vehicles),
            color="#3b82f6",
        ),
        StatusDistributionPoint(
            status="Maintenance",
            count=sum(v.status == VehicleStatus.MAINTENANCE for v in vehicles),
            color="#f59e0b",
        ),
        StatusDistributionPoint(
            status="Offline",
            count=sum(v.status == VehicleStatus.OFFLINE for v in vehicles),
            color="#6b7280",
        ),
    ]

    model_colors = {"Maki": "#3b82f6", "Lightning": "#22c55e", "Marium": "#f59e0b"}
    model_distribution = [
        ModelDistributionPoint(
            model=model,
            count=sum(v.model == model for v in vehicles),
            weekly_reference_price=weekly_price,
            color=model_colors.get(model, "#8b5cf6"),
        )
        for model, weekly_price in MODEL_WEEKLY_REFERENCE.items()
    ]

    hub_names = list(dict.fromkeys([*HUB_NAMES, *(v.hub for v in vehicles)]))
    hub_performance: list[HubPerformancePoint] = []
    for hub in hub_names:
        hub_vehicles = [v for v in vehicles if v.hub == hub]
        hub_rented = sum(v.status == VehicleStatus.RENTED for v in hub_vehicles)
        hub_rentals = [r for r in rentals if r.pickup_location == hub]
        hub_performance.append(
            HubPerformancePoint(
                hub=hub,
                vehicles=len(hub_vehicles),
                rentals=sum(r.status == RentalStatus.ACTIVE for r in hub_rentals),
                revenue=sum(
                    r.total_amount for r in hub_rentals if r.status != RentalStatus.UPCOMING
                ),
                utilization=(
                    0
                    if not hub_vehicles
                    else round((hub_rented / len(hub_vehicles)) * 100)
                ),
            )
        )

    plan_colors = {
        RentalPlan.HOURLY: ("Hourly", "#14b8a6"),
        RentalPlan.DAILY: ("Daily", "#22c55e"),
        RentalPlan.WEEKLY: ("Weekly", "#3b82f6"),
        RentalPlan.MONTHLY: ("Monthly", "#f59e0b"),
    }
    rental_plan_distribution: list[RentalPlanDistributionPoint] = []
    for plan, (label, color) in plan_colors.items():
        count = sum(r.plan == plan for r in rentals)
        rental_plan_distribution.append(
            RentalPlanDistributionPoint(
                plan=label,
                count=count,
                percentage=0 if not rentals else round((count / len(rentals)) * 100),
                color=color,
            )
        )

    maintenance_trends: list[MaintenanceTrendPoint] = []
    for index in range(6):
        key = _month_key_offset(5 - index, today)
        month_records = [
            m for m in maintenance if m.scheduled_date.strftime("%Y-%m") == key
        ]
        maintenance_trends.append(
            MaintenanceTrendPoint(
                month=_month_label(key),
                completed=sum(m.status == MaintenanceStatus.COMPLETED for m in month_records),
                scheduled=sum(m.status == MaintenanceStatus.SCHEDULED for m in month_records),
                in_progress=sum(m.status == MaintenanceStatus.IN_PROGRESS for m in month_records),
                overdue=sum(m.status == MaintenanceStatus.OVERDUE for m in month_records),
                cost=sum(m.cost for m in month_records),
            )
        )

    rental_duration_trend: list[RentalDurationPoint] = []
    for index in range(12):
        key = _month_key_offset(11 - index, today)
        month_rentals = [r for r in rentals if r.start_date.strftime("%Y-%m") == key]
        duration = (
            0.0
            if not month_rentals
            else round(
                sum((r.end_date - r.start_date).days for r in month_rentals)
                / len(month_rentals),
                1,
            )
        )
        rental_duration_trend.append(
            RentalDurationPoint(month=_month_label(key), duration=duration)
        )

    rental_map = {rental.id: rental for rental in rentals}
    active_return_rentals = sorted(
        [r for r in rentals if r.status == RentalStatus.ACTIVE],
        key=lambda r: r.end_date,
    )[:5]
    active_return_responses = await rental_responses(db, active_return_rentals)
    upcoming_returns = [
        UpcomingReturn(
            **response.model_dump(),
            hours_until_return=max(1, (rental_map[response.id].end_date - today).days) * 24,
        )
        for response in active_return_responses
    ]

    alert_records = sorted(
        [
            m
            for m in maintenance
            if m.status in (MaintenanceStatus.OVERDUE, MaintenanceStatus.SCHEDULED)
        ],
        key=lambda m: (
            0 if m.status == MaintenanceStatus.OVERDUE else 1,
            m.scheduled_date,
        ),
    )[:5]
    alert_responses = await maintenance_responses(db, alert_records)
    maintenance_alerts = [
        MaintenanceAlert(
            **response.model_dump(),
            urgency="high" if response.status == MaintenanceStatus.OVERDUE else "medium",
        )
        for response in alert_responses
    ]

    activities: list[ActivityItem] = []
    if active_return_rentals:
        first = active_return_rentals[0]
        activities.append(
            ActivityItem(
                id=len(activities) + 1,
                type="rental_started",
                message=(
                    f"Rental {first.booking_reference} started for "
                    f"{first.pickup_location} ({first.code})"
                ),
                time=_relative_time(first.updated_at),
                status="info",
            )
        )
    completed_rentals = sorted(
        [r for r in rentals if r.status == RentalStatus.COMPLETED],
        key=lambda r: r.actual_return_date or r.end_date,
        reverse=True,
    )
    if completed_rentals:
        rental = completed_rentals[0]
        activities.append(
            ActivityItem(
                id=len(activities) + 1,
                type="vehicle_returned",
                message=f"Rental {rental.booking_reference} returned to {rental.return_location}",
                time=_relative_time(rental.updated_at),
                status="success",
            )
        )
    completed_maintenance = sorted(
        [m for m in maintenance if m.status == MaintenanceStatus.COMPLETED],
        key=lambda m: m.completed_date or m.scheduled_date,
        reverse=True,
    )
    if completed_maintenance:
        record = completed_maintenance[0]
        activities.append(
            ActivityItem(
                id=len(activities) + 1,
                type="maintenance_completed",
                message=f"Maintenance {record.code} completed for {record.hub}",
                time=_relative_time(record.updated_at),
                status="success",
            )
        )
    if customers:
        customer = max(customers, key=lambda c: c.created_at)
        activities.append(
            ActivityItem(
                id=len(activities) + 1,
                type="new_customer",
                message=f"Customer registered: {customer.name} ({customer.code})",
                time=_relative_time(customer.created_at),
                status="info",
            )
        )
    paid_rentals = [r for r in rentals if str(r.payment_status.value) == "paid"]
    if paid_rentals:
        rental = max(paid_rentals, key=lambda r: r.created_at)
        activities.append(
            ActivityItem(
                id=len(activities) + 1,
                type="payment_received",
                message=(
                    f"Payment recorded for rental {rental.booking_reference} "
                    f"(INR {rental.total_amount:,})"
                ),
                time=_relative_time(rental.updated_at),
                status="success",
            )
        )
    overdue_maintenance = [
        m for m in maintenance if m.status == MaintenanceStatus.OVERDUE
    ]
    if overdue_maintenance:
        record = min(overdue_maintenance, key=lambda m: m.scheduled_date)
        activities.append(
            ActivityItem(
                id=len(activities) + 1,
                type="maintenance_due",
                message=f"Maintenance {record.code} is overdue at {record.hub}",
                time=_relative_time(record.updated_at),
                status="warning",
            )
        )

    return DashboardOverviewResponse(
        kpis=kpis,
        revenue_chart=revenue_chart,
        utilization_chart=utilization_chart,
        status_distribution=status_distribution,
        model_distribution=model_distribution,
        hub_performance=hub_performance,
        rental_plan_distribution=rental_plan_distribution,
        maintenance_trends=maintenance_trends,
        rental_duration_trend=rental_duration_trend,
        recent_activity=activities,
        upcoming_returns=upcoming_returns,
        maintenance_alerts=maintenance_alerts,
    )

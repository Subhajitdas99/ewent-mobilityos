"""Centralized role -> permission definitions (single source of truth).

The API enforces these permissions through FastAPI dependencies. The frontend
mirrors this matrix only to hide/disable UI; the backend remains the boundary.
"""

from enum import StrEnum

from app.models.user import UserRole


class Permission(StrEnum):
    DASHBOARD_VIEW = "dashboard:view"

    USERS_LIST = "users:list"
    USERS_CREATE = "users:create"
    USERS_READ = "users:read"
    USERS_UPDATE = "users:update"
    USERS_TOGGLE_STATUS = "users:toggle_status"

    FLEET_VIEW = "fleet:view"
    FLEET_MANAGE = "fleet:manage"

    RENTALS_VIEW = "rentals:view"
    RENTALS_MANAGE = "rentals:manage"

    CUSTOMERS_VIEW = "customers:view"
    CUSTOMERS_MANAGE = "customers:manage"

    MAINTENANCE_VIEW = "maintenance:view"
    MAINTENANCE_MANAGE = "maintenance:manage"

    ANALYTICS_VIEW = "analytics:view"

    SETTINGS_VIEW = "settings:view"
    SETTINGS_MANAGE = "settings:manage"


ROLE_PERMISSIONS: dict[UserRole, frozenset[Permission]] = {
    UserRole.ADMIN: frozenset(Permission),
    UserRole.FLEET_MANAGER: frozenset(
        {
            Permission.DASHBOARD_VIEW,
            Permission.FLEET_VIEW,
            Permission.FLEET_MANAGE,
            Permission.RENTALS_VIEW,
            Permission.MAINTENANCE_VIEW,
            Permission.ANALYTICS_VIEW,
        }
    ),
    UserRole.OPERATIONS_STAFF: frozenset(
        {
            Permission.DASHBOARD_VIEW,
            Permission.FLEET_VIEW,
            Permission.RENTALS_VIEW,
            Permission.RENTALS_MANAGE,
            Permission.CUSTOMERS_VIEW,
            Permission.CUSTOMERS_MANAGE,
        }
    ),
    UserRole.MAINTENANCE_STAFF: frozenset(
        {
            Permission.DASHBOARD_VIEW,
            Permission.FLEET_VIEW,
            Permission.MAINTENANCE_VIEW,
            Permission.MAINTENANCE_MANAGE,
        }
    ),
    UserRole.VIEWER: frozenset(
        {
            Permission.DASHBOARD_VIEW,
            Permission.FLEET_VIEW,
            Permission.RENTALS_VIEW,
            Permission.CUSTOMERS_VIEW,
            Permission.MAINTENANCE_VIEW,
            Permission.ANALYTICS_VIEW,
        }
    ),
}


def role_has_permission(role: UserRole, permission: Permission) -> bool:
    return permission in ROLE_PERMISSIONS.get(role, frozenset())


def permissions_for_role(role: UserRole) -> list[str]:
    return sorted(p.value for p in ROLE_PERMISSIONS.get(role, frozenset()))

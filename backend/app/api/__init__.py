from fastapi import APIRouter

from app.api.auth import router as auth_router
from app.api.customers import router as customers_router
from app.api.dashboard import router as dashboard_router
from app.api.health import router as health_router
from app.api.maintenance import router as maintenance_router
from app.api.rentals import router as rentals_router
from app.api.users import router as users_router
from app.api.vehicles import router as vehicles_router

api_router = APIRouter()
api_router.include_router(health_router, tags=["health"])
api_router.include_router(auth_router)
api_router.include_router(users_router)
api_router.include_router(vehicles_router)
api_router.include_router(customers_router)
api_router.include_router(rentals_router)
api_router.include_router(maintenance_router)
api_router.include_router(dashboard_router)

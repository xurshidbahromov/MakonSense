from fastapi import APIRouter
from app.api.v1.endpoints import (
    admin,
    ai,
    analytics,
    auth,
    billing,
    health,
    leads,
    locations,
    poi,
    reports,
    spatial,
)

api_router = APIRouter()

api_router.include_router(health.router, tags=["Health"])
api_router.include_router(admin.router, prefix="/admin", tags=["Founder Admin"])
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(locations.router, prefix="/locations", tags=["Saved Locations"])
api_router.include_router(spatial.router, prefix="/spatial", tags=["Spatial OSM Proxy"])
api_router.include_router(ai.router, prefix="/ai", tags=["MakonAI Consultant"])
api_router.include_router(leads.router, prefix="/leads", tags=["B2B Leads & Demo"])
api_router.include_router(billing.router, prefix="/billing", tags=["Billing & Checkout"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])
api_router.include_router(poi.router, prefix="/poi", tags=["POI & Spatial"])
api_router.include_router(reports.router, prefix="/reports", tags=["Reports"])

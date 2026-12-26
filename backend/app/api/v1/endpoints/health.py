from fastapi import APIRouter
from app.core.config import settings
from app.core.database import check_db_connection, get_app_db_backend
from app.services.osm_proxy_service import get_osm_cache_stats

router = APIRouter()


@router.get("/health")
async def health_check():
    """Health check endpoint verifying system state, persistence layer, and OSM cache stats."""
    db_ok = await check_db_connection()
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "database": {
            "spatial_postgis": {
                "connected": db_ok,
                "mode": "PostGIS Live" if db_ok else "Embedded Spatial Fallback Active",
            },
            "app_persistence": get_app_db_backend(),
        },
        "osm_proxy_cache": get_osm_cache_stats(),
        "ai_advisor": {
            "provider": "gemini" if bool((settings.GEMINI_API_KEY or "").strip()) else "spatial-rule-engine",
            "model": settings.GEMINI_MODEL if bool((settings.GEMINI_API_KEY or "").strip()) else "makonai-v1",
        },
        "target_city": "Tashkent, Uzbekistan",
    }

from fastapi import APIRouter
from app.core.config import settings
from app.core.database import check_db_connection, get_app_db_backend
from app.services.osm_proxy_service import get_osm_cache_stats

router = APIRouter()


@router.get("/health")
async def health_check():
    """Health & production-readiness endpoint (zero secrets exposed)."""
    db_ok = await check_db_connection()
    gemini_ready = bool((settings.GEMINI_API_KEY or "").strip())
    payme_ready = bool((settings.PAYME_MERCHANT_KEY or "").strip())
    click_ready = bool((settings.CLICK_SECRET_KEY or "").strip() and (settings.CLICK_SERVICE_ID or "").strip())
    webhook_secret_ready = bool(
        (settings.BILLING_WEBHOOK_SECRET or "").strip()
        and "change-this" not in (settings.BILLING_WEBHOOK_SECRET or "").lower()
    )
    telegram_ready = bool(
        (settings.TELEGRAM_BOT_TOKEN or "").strip() and (settings.TELEGRAM_CHAT_ID or "").strip()
    )

    warnings = []
    if settings.ENV == "production":
        if not settings.has_strong_secret_key:
            warnings.append("SECRET_KEY_WEAK_OR_DEFAULT")
        if not db_ok:
            warnings.append("POSTGIS_OFFLINE_FALLBACK_ACTIVE")
        if not gemini_ready:
            warnings.append("GEMINI_API_KEY_UNSET")
        if not (payme_ready or click_ready):
            warnings.append("NO_LIVE_PAYMENT_GATEWAY_CONFIGURED")

    return {
        "status": "healthy",
        "env": settings.ENV,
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
            "provider": "gemini" if gemini_ready else "spatial-rule-engine",
            "model": settings.GEMINI_MODEL if gemini_ready else "makonai-v2",
            "vision_enabled": gemini_ready,
            "agentic_finder_enabled": True,
        },
        "payments": {
            "payme_configured": payme_ready,
            "click_configured": click_ready,
            "webhook_secret_configured": webhook_secret_ready,
            "sandbox_confirm_enabled": settings.ALLOW_SANDBOX_PAYMENT_CONFIRM,
        },
        "notifications": {
            "telegram_configured": telegram_ready,
        },
        "warnings": warnings,
        "target_city": "Tashkent, Uzbekistan",
    }

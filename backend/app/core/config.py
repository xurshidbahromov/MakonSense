import os
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "MakonSense Spatial Intelligence"
    VERSION: str = "2.0.0"
    API_V1_STR: str = "/api/v1"
    ENV: str = "development"
    ENABLE_API_DOCS: bool = False

    # Security & JWT
    SECRET_KEY: str = os.getenv(
        "SECRET_KEY",
        "makonsense-dev-secret-change-in-production-9f8e7d6c5b4a3210",
    )
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    # Comma-separated emails/phones granted Founder Admin Dashboard (/admin) access
    ADMIN_IDENTIFIERS: str = os.getenv("ADMIN_IDENTIFIERS", "")

    # Payment webhook & sandbox confirmation safety
    BILLING_WEBHOOK_SECRET: str = os.getenv("BILLING_WEBHOOK_SECRET", "")
    PAYME_MERCHANT_KEY: str = os.getenv("PAYME_MERCHANT_KEY", "")
    CLICK_SECRET_KEY: str = os.getenv("CLICK_SECRET_KEY", "")
    CLICK_SERVICE_ID: str = os.getenv("CLICK_SERVICE_ID", "")
    ALLOW_SANDBOX_PAYMENT_CONFIRM: bool = False
    RATE_LIMIT_ENABLED: bool = True

    # Database configuration
    DATABASE_URL: str = (
        "postgresql+asyncpg://makon_admin:makon_secure_password@localhost:5432/makonsense_db"
    )
    SYNC_DATABASE_URL: str = (
        "postgresql://makon_admin:makon_secure_password@localhost:5432/makonsense_db"
    )
    SQLITE_FALLBACK_URL: str = "sqlite+aiosqlite:///./makonsense_app.db"
    USE_FALLBACK_SPATIAL: bool = True

    # OpenStreetMap Proxy Configuration
    OSM_USER_AGENT: str = "MakonSense-Spatial-Intelligence/1.1 (https://makonsense.uz; contact@makonsense.uz)"
    OSM_CACHE_TTL_SECONDS: int = 60 * 60 * 24  # 24 hours
    OSM_SEARCH_CACHE_TTL_SECONDS: int = 60 * 60 * 12  # 12 hours

    # Telegram Bot Lead & Order Notifications (optional; set in .env for instant alerts)
    TELEGRAM_BOT_TOKEN: str = os.getenv("TELEGRAM_BOT_TOKEN", "")
    TELEGRAM_CHAT_ID: str = os.getenv("TELEGRAM_CHAT_ID", "")

    # Gemini AI Strategic Consultant (optional; falls back to spatial rule engine if unset)
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-flash-lite-latest")

    # Freemium Quotas
    FREE_DAILY_SCANS: int = 10
    FREE_AUDIT_REPORTS: int = 1

    # CORS Configuration (restrict via CORS_ORIGINS env in production)
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://localhost:3000",
        "http://localhost:8000",
    ]

    # Default city focus (Tashkent Center: Amir Temur Square)
    TASHKENT_LAT: float = 41.311081
    TASHKENT_LON: float = 69.240562

    # MakonScore Factor Weights
    WEIGHT_TRANSIT: float = 0.30
    WEIGHT_ANCHOR: float = 0.25
    WEIGHT_COMPETITION: float = 0.25
    WEIGHT_RESIDENTIAL: float = 0.20

    @property
    def has_strong_secret_key(self) -> bool:
        key = (self.SECRET_KEY or "").strip()
        return (
            len(key) >= 32
            and "change-this" not in key.lower()
            and "makonsense-dev-secret" not in key.lower()
        )

    @property
    def admin_identifier_set(self) -> set[str]:
        raw = self.ADMIN_IDENTIFIERS or ""
        return {
            item.strip().lower().replace(" ", "")
            for item in raw.split(",")
            if item.strip()
        }

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


settings = Settings()

import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import init_app_db
from app.core.rate_limit import SlidingWindowRateLimitMiddleware
from app.api.v1.router import api_router

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger("makonsense.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info(f"Starting {settings.PROJECT_NAME} v{settings.VERSION} (env={settings.ENV})")
    if settings.ENV == "production" and not settings.has_strong_secret_key:
        logger.warning(
            "SECURITY WARNING: Running in production with default/short SECRET_KEY. "
            "Set a 64-char hex secret via `openssl rand -hex 32` in .env!"
        )
    db_backend = await init_app_db()
    logger.info(f"Application persistence active: {db_backend}")
    logger.info(
        f"MakonAI provider: {'gemini:' + settings.GEMINI_MODEL if (settings.GEMINI_API_KEY or '').strip() else 'spatial-rule-engine'}"
    )
    logger.info(f"Spatial Target: Tashkent [{settings.TASHKENT_LAT}, {settings.TASHKENT_LON}]")
    yield
    logger.info(f"Shutting down {settings.PROJECT_NAME}")


_show_docs = settings.ENV != "production" or settings.ENABLE_API_DOCS

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Spatial Intelligence & Location Analytics Platform for Uzbekistan",
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url="/docs" if _show_docs else None,
    redoc_url="/redoc" if _show_docs else None,
    lifespan=lifespan,
)

# Restrict CORS origins cleanly from config
allow_origins = settings.CORS_ORIGINS if settings.ENV == "production" else list(set(settings.CORS_ORIGINS + ["*"]))
app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials="*" not in allow_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Protect Auth, AI, and Billing endpoints against brute-force & quota abuse
app.add_middleware(SlidingWindowRateLimitMiddleware)

# Include API v1 Router
app.include_router(api_router, prefix=settings.API_V1_STR)


@app.get("/")
def root():
    return {
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "docs_url": "/docs",
        "api_v1": settings.API_V1_STR,
        "market": "Uzbekistan",
        "slogan": "Spatial Intelligence for Urban Decisions",
    }

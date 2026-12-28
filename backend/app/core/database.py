import logging
from typing import AsyncGenerator, Optional
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import declarative_base

from app.core.config import settings
from app.models.app_models import AppBase

logger = logging.getLogger("makonsense.database")

Base = declarative_base()

# Primary PostgreSQL/PostGIS engine (used for spatial queries & production persistence)
try:
    engine = create_async_engine(
        settings.DATABASE_URL,
        echo=False,
        future=True,
        pool_pre_ping=True,
    )
    async_session_factory = async_sessionmaker(
        engine,
        class_=AsyncSession,
        expire_on_commit=False,
    )
except Exception as e:
    logger.warning(f"Could not initialize PostgreSQL engine: {e}")
    engine = None
    async_session_factory = None

# Application persistence engine (auto-uses PostgreSQL if reachable, else local persistent SQLite)
_app_engine = None
_app_session_factory: Optional[async_sessionmaker] = None
_app_db_backend: str = "uninitialized"


async def _ensure_saved_locations_crm_columns(conn) -> None:
    """Safely adds Deal CRM columns to existing saved_locations tables without dropping data."""
    columns_to_add = [
        ("deal_status", "VARCHAR(32) DEFAULT 'reviewing' NOT NULL"),
        ("asking_rent_sqm_usd", "FLOAT"),
        ("note", "TEXT"),
    ]
    for col_name, col_def in columns_to_add:
        try:
            await conn.execute(text(f"ALTER TABLE saved_locations ADD COLUMN {col_name} {col_def}"))
        except Exception:
            # Column already exists — safe to ignore on both SQLite and PostgreSQL
            pass


async def init_app_db(override_url: Optional[str] = None) -> str:
    """
    Initializes application persistence tables (users, saved_locations, audit_reports, osm_cache).
    Prefers PostgreSQL when reachable; cleanly falls back to local SQLite (aiosqlite) for standalone dev.
    """
    global _app_engine, _app_session_factory, _app_db_backend

    if override_url:
        _app_engine = create_async_engine(override_url, echo=False, future=True)
        _app_session_factory = async_sessionmaker(
            _app_engine, class_=AsyncSession, expire_on_commit=False
        )
        async with _app_engine.begin() as conn:
            await conn.run_sync(AppBase.metadata.create_all)
            await _ensure_saved_locations_crm_columns(conn)
        _app_db_backend = "sqlite-test" if "sqlite" in override_url else "postgresql"
        return _app_db_backend

    if await check_db_connection() and engine is not None and async_session_factory is not None:
        _app_engine = engine
        _app_session_factory = async_session_factory
        async with _app_engine.begin() as conn:
            await conn.run_sync(AppBase.metadata.create_all)
            await _ensure_saved_locations_crm_columns(conn)
        _app_db_backend = "postgresql"
        logger.info("Application persistence initialized on PostgreSQL")
        return _app_db_backend

    # Local persistent SQLite fallback so Auth, Saved Locations, Reports & OSM Cache ALWAYS work
    _app_engine = create_async_engine(
        settings.SQLITE_FALLBACK_URL,
        echo=False,
        future=True,
    )
    _app_session_factory = async_sessionmaker(
        _app_engine, class_=AsyncSession, expire_on_commit=False
    )
    async with _app_engine.begin() as conn:
        await conn.run_sync(AppBase.metadata.create_all)
        await _ensure_saved_locations_crm_columns(conn)
    _app_db_backend = "sqlite-local"
    logger.info(
        f"PostgreSQL offline — application persistence active on SQLite ({settings.SQLITE_FALLBACK_URL})"
    )
    return _app_db_backend


def get_app_db_backend() -> str:
    return _app_db_backend


async def get_db() -> AsyncGenerator[Optional[AsyncSession], None]:
    """Dependency for PostGIS spatial queries (returns None when PostGIS is offline)."""
    if async_session_factory is None:
        yield None
        return

    async with async_session_factory() as session:
        try:
            yield session
        except Exception as e:
            await session.rollback()
            logger.error(f"Database session error: {e}")
            raise
        finally:
            await session.close()


async def get_app_db() -> AsyncGenerator[AsyncSession, None]:
    """Dependency for guaranteed application persistence (PostgreSQL or local SQLite)."""
    global _app_session_factory
    if _app_session_factory is None:
        await init_app_db()

    assert _app_session_factory is not None
    async with _app_session_factory() as session:
        try:
            yield session
        except Exception as e:
            await session.rollback()
            # Avoid logging normal FastAPI HTTPExceptions (401/404/409) as DB errors
            if type(e).__name__ != "HTTPException":
                logger.error(f"App DB session error: {e}")
            raise
        finally:
            await session.close()


async def check_db_connection() -> bool:
    """Check if PostgreSQL/PostGIS connection is active."""
    if engine is None:
        return False
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
            return True
    except Exception:
        return False

import asyncio
import json
import logging
import time
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional, Tuple

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.app_models import OsmCacheEntry

logger = logging.getLogger("makonsense.osm_proxy")

OVERPASS_ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://lz4.overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]

# L1 in-memory cache: key -> (expires_monotonic, payload)
_memory_cache: Dict[str, Tuple[float, Any]] = {}
_MEMORY_CACHE_MAX = 500

# Polite upstream Nominatim rate limiter (respects OSM 1 req/sec usage policy)
_nominatim_lock = asyncio.Lock()
_last_nominatim_call: float = 0.0

_stats = {
    "memory_hits": 0,
    "db_hits": 0,
    "upstream_calls": 0,
    "upstream_errors": 0,
}


def get_osm_cache_stats() -> Dict[str, Any]:
    return {
        **_stats,
        "memory_entries": len(_memory_cache),
    }


def _snap_coord(val: float, precision: int) -> float:
    return round(val, precision)


def _put_memory(key: str, payload: Any, ttl_seconds: int) -> None:
    if len(_memory_cache) >= _MEMORY_CACHE_MAX:
        # Evict oldest 20% entries
        keys_to_drop = list(_memory_cache.keys())[: _MEMORY_CACHE_MAX // 5]
        for k in keys_to_drop:
            _memory_cache.pop(k, None)
    _memory_cache[key] = (time.monotonic() + ttl_seconds, payload)


async def _get_cached(db: AsyncSession, cache_key: str) -> Optional[Any]:
    # L1: In-memory
    mem = _memory_cache.get(cache_key)
    if mem is not None:
        exp_ts, payload = mem
        if time.monotonic() < exp_ts:
            _stats["memory_hits"] += 1
            return payload
        _memory_cache.pop(cache_key, None)

    # L2: Persistent DB cache (PostgreSQL or SQLite)
    try:
        result = await db.execute(
            select(OsmCacheEntry).where(OsmCacheEntry.cache_key == cache_key)
        )
        row = result.scalar_one_or_none()
        if row is not None:
            now = datetime.now(timezone.utc)
            expires = row.expires_at
            if expires.tzinfo is None:
                expires = expires.replace(tzinfo=timezone.utc)
            if expires > now:
                payload = json.loads(row.payload_json)
                remaining_ttl = max(60, int((expires - now).total_seconds()))
                _put_memory(cache_key, payload, remaining_ttl)
                _stats["db_hits"] += 1
                return payload
    except Exception as exc:
        logger.debug(f"OSM DB cache read skipped: {exc}")

    return None


async def _set_cached(
    db: AsyncSession,
    cache_key: str,
    endpoint_type: str,
    payload: Any,
    ttl_seconds: int,
) -> None:
    _put_memory(cache_key, payload, ttl_seconds)
    try:
        expires_at = datetime.now(timezone.utc) + timedelta(seconds=ttl_seconds)
        serialized = json.dumps(payload, ensure_ascii=False)
        existing = await db.get(OsmCacheEntry, cache_key)
        if existing is not None:
            existing.payload_json = serialized
            existing.expires_at = expires_at
        else:
            db.add(
                OsmCacheEntry(
                    cache_key=cache_key,
                    endpoint_type=endpoint_type,
                    payload_json=serialized,
                    expires_at=expires_at,
                )
            )
        await db.commit()
    except Exception as exc:
        await db.rollback()
        logger.debug(f"OSM DB cache write skipped: {exc}")


async def _throttled_nominatim_get(url: str, params: Dict[str, Any]) -> Any:
    global _last_nominatim_call
    async with _nominatim_lock:
        elapsed = time.monotonic() - _last_nominatim_call
        if elapsed < 1.05:
            await asyncio.sleep(1.05 - elapsed)
        _last_nominatim_call = time.monotonic()

    _stats["upstream_calls"] += 1
    headers = {
        "User-Agent": settings.OSM_USER_AGENT,
        "Accept": "application/json",
        "Accept-Language": "uz,en,ru",
    }
    async with httpx.AsyncClient(timeout=5.0) as client:
        resp = await client.get(url, params=params, headers=headers)
        resp.raise_for_status()
        return resp.json()


async def reverse_geocode_cached(
    db: AsyncSession, lat: float, lon: float
) -> Dict[str, Any]:
    # Snap to ~11m grid (4 decimal places) for high cache hit rate
    s_lat = _snap_coord(lat, 4)
    s_lon = _snap_coord(lon, 4)
    cache_key = f"rev:{s_lat:.4f}:{s_lon:.4f}"

    cached = await _get_cached(db, cache_key)
    if cached is not None:
        return {"cached": True, "data": cached}

    try:
        data = await _throttled_nominatim_get(
            "https://nominatim.openstreetmap.org/reverse",
            {
                "format": "jsonv2",
                "lat": f"{s_lat:.5f}",
                "lon": f"{s_lon:.5f}",
                "zoom": 18,
                "addressdetails": 1,
            },
        )
        await _set_cached(
            db, cache_key, "reverse", data, settings.OSM_CACHE_TTL_SECONDS
        )
        return {"cached": False, "data": data}
    except Exception as exc:
        _stats["upstream_errors"] += 1
        logger.warning(f"Nominatim reverse geocode unavailable: {exc}")
        return {"cached": False, "data": None, "error": "upstream_unavailable"}


async def search_places_cached(db: AsyncSession, query: str) -> Dict[str, Any]:
    normalized_q = " ".join(query.strip().lower().split())
    if len(normalized_q) < 2:
        return {"cached": True, "results": []}

    cache_key = f"srch:uz:{normalized_q[:96]}"
    cached = await _get_cached(db, cache_key)
    if cached is not None:
        return {"cached": True, "results": cached}

    try:
        results = await _throttled_nominatim_get(
            "https://nominatim.openstreetmap.org/search",
            {
                "format": "jsonv2",
                "countrycodes": "uz",
                "q": normalized_q,
                "addressdetails": 1,
                "limit": 6,
            },
        )
        if not isinstance(results, list):
            results = []
        await _set_cached(
            db, cache_key, "search", results, settings.OSM_SEARCH_CACHE_TTL_SECONDS
        )
        return {"cached": False, "results": results}
    except Exception as exc:
        _stats["upstream_errors"] += 1
        logger.warning(f"Nominatim search unavailable: {exc}")
        return {"cached": False, "results": [], "error": "upstream_unavailable"}


async def overpass_scan_cached(
    db: AsyncSession, lat: float, lon: float, radius_meters: int
) -> Dict[str, Any]:
    # Snap coordinates to ~55m grid & bucket radius to 100m increments for high cache reuse
    s_lat = round(round(lat * 2000) / 2000, 4)
    s_lon = round(round(lon * 2000) / 2000, 4)
    scan_radius = max(500, min(1500, int(round(radius_meters / 100.0) * 100)))
    bldg_radius = min(500, scan_radius)
    cache_key = f"ovp:{s_lat:.4f}:{s_lon:.4f}:{scan_radius}"

    cached = await _get_cached(db, cache_key)
    if cached is not None:
        return {"cached": True, "elements": cached}

    overpass_ql = (
        f"[out:json][timeout:6];("
        f'nwr["amenity"](around:{scan_radius},{s_lat:.5f},{s_lon:.5f});'
        f'nwr["shop"](around:{scan_radius},{s_lat:.5f},{s_lon:.5f});'
        f'nwr["healthcare"](around:{scan_radius},{s_lat:.5f},{s_lon:.5f});'
        f'nwr["office"](around:{scan_radius},{s_lat:.5f},{s_lon:.5f});'
        f'nwr["highway"="bus_stop"](around:{scan_radius},{s_lat:.5f},{s_lon:.5f});'
        f'nwr["public_transport"](around:{scan_radius},{s_lat:.5f},{s_lon:.5f});'
        f'nwr["railway"~"station|subway_entrance"](around:1000,{s_lat:.5f},{s_lon:.5f});'
        f'way["building"](around:{bldg_radius},{s_lat:.5f},{s_lon:.5f});'
        f");out center tags qt 240;"
    )

    headers = {
        "User-Agent": settings.OSM_USER_AGENT,
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
    }

    _stats["upstream_calls"] += 1
    async with httpx.AsyncClient(timeout=6.5) as client:
        for endpoint in OVERPASS_ENDPOINTS:
            try:
                resp = await client.post(
                    endpoint,
                    content=f"data={overpass_ql}",
                    headers=headers,
                )
                if resp.status_code == 200:
                    payload = resp.json()
                    elements = payload.get("elements", [])
                    if isinstance(elements, list):
                        await _set_cached(
                            db,
                            cache_key,
                            "overpass",
                            elements,
                            settings.OSM_CACHE_TTL_SECONDS,
                        )
                        return {"cached": False, "elements": elements}
            except Exception as exc:
                logger.debug(f"Overpass mirror {endpoint} failed: {exc}")
                continue

    _stats["upstream_errors"] += 1
    return {"cached": False, "elements": [], "error": "upstream_unavailable"}

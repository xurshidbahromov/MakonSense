from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_app_db
from app.models.schemas import IsochroneRequest, OverpassScanRequest
from app.services.osm_proxy_service import (
    overpass_scan_cached,
    reverse_geocode_cached,
    search_places_cached,
    walking_isochrone_cached,
)

router = APIRouter()


@router.get("/reverse")
async def spatial_reverse_geocode(
    lat: float = Query(..., ge=-90.0, le=90.0),
    lon: float = Query(..., ge=-180.0, le=180.0),
    app_db: AsyncSession = Depends(get_app_db),
):
    """Server-side cached OpenStreetMap Nominatim reverse geocoder."""
    return await reverse_geocode_cached(app_db, lat, lon)


@router.get("/search")
async def spatial_search_places(
    q: str = Query(..., min_length=2, max_length=120),
    app_db: AsyncSession = Depends(get_app_db),
):
    """Server-side cached OpenStreetMap search restricted to Uzbekistan."""
    return await search_places_cached(app_db, q)


@router.post("/overpass")
async def spatial_overpass_scan(
    payload: OverpassScanRequest,
    app_db: AsyncSession = Depends(get_app_db),
):
    """Server-side 2-tier cached OpenStreetMap Overpass POI, Transit & Building scanner."""
    return await overpass_scan_cached(
        app_db,
        lat=payload.latitude,
        lon=payload.longitude,
        radius_meters=payload.radius_meters,
    )


@router.post("/isochrone")
async def spatial_walking_isochrone(
    payload: IsochroneRequest,
    app_db: AsyncSession = Depends(get_app_db),
):
    """Server-side 2-tier cached real street-network walking isochrone (OSRM foot router with urban-grid fallback)."""
    return await walking_isochrone_cached(
        app_db,
        lat=payload.latitude,
        lon=payload.longitude,
        radius_meters=payload.radius_meters,
        profile=payload.profile,
    )

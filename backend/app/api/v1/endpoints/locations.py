import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_app_db
from app.core.security import get_current_user
from app.models.app_models import SavedLocationRecord, User
from app.models.schemas import (
    Coordinates,
    SavedLocationCreate,
    SavedLocationMetaUpdate,
    SavedLocationResponse,
)

router = APIRouter()


def _to_response(record: SavedLocationRecord) -> SavedLocationResponse:
    saved_time = (
        record.created_at.strftime("%d.%m %H:%M")
        if record.created_at is not None
        else "Saqlangan"
    )
    return SavedLocationResponse(
        id=record.id,
        name=record.name,
        district=record.district,
        coordinates=Coordinates(latitude=record.latitude, longitude=record.longitude),
        category=record.category,
        radiusMeters=record.radius_meters,
        score=record.score,
        status=record.status,
        savedAt=saved_time,
        dealStatus=getattr(record, "deal_status", None) or "reviewing",
        askingRentSqmUsd=getattr(record, "asking_rent_sqm_usd", None),
        note=getattr(record, "note", None),
    )


@router.get("", response_model=List[SavedLocationResponse])
async def list_saved_locations(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_app_db),
):
    """Returns all locations saved by the authenticated user (most recent first)."""
    result = await db.execute(
        select(SavedLocationRecord)
        .where(SavedLocationRecord.user_id == current_user.id)
        .order_by(desc(SavedLocationRecord.created_at))
        .limit(50)
    )
    records = result.scalars().all()
    return [_to_response(r) for r in records]


@router.post("", response_model=SavedLocationResponse, status_code=status.HTTP_201_CREATED)
async def save_location(
    payload: SavedLocationCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_app_db),
):
    """Saves or updates a spatial bookmark for the authenticated user."""
    result = await db.execute(
        select(SavedLocationRecord).where(
            SavedLocationRecord.user_id == current_user.id,
            SavedLocationRecord.category == payload.category,
        )
    )
    existing_rows = result.scalars().all()

    # Deduplicate within ~45m for the same business category
    for row in existing_rows:
        if (
            abs(row.latitude - payload.coordinates.latitude) < 0.0004
            and abs(row.longitude - payload.coordinates.longitude) < 0.0004
        ):
            row.name = payload.name.strip()
            row.district = payload.district.strip()
            row.radius_meters = payload.radiusMeters
            row.score = payload.score
            row.status = payload.status
            await db.commit()
            await db.refresh(row)
            return _to_response(row)

    record = SavedLocationRecord(
        id=f"loc_{uuid.uuid4().hex[:12]}",
        user_id=current_user.id,
        name=payload.name.strip(),
        district=payload.district.strip(),
        latitude=payload.coordinates.latitude,
        longitude=payload.coordinates.longitude,
        category=payload.category,
        radius_meters=payload.radiusMeters,
        score=payload.score,
        status=payload.status,
    )
    db.add(record)
    await db.commit()
    await db.refresh(record)
    return _to_response(record)


@router.patch("/{location_id}", response_model=SavedLocationResponse)
async def update_saved_location_meta(
    location_id: str,
    payload: SavedLocationMetaUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_app_db),
):
    """Updates Deal CRM metadata (pipeline status, asking rent, private note) for a saved location."""
    result = await db.execute(
        select(SavedLocationRecord).where(
            SavedLocationRecord.id == location_id,
            SavedLocationRecord.user_id == current_user.id,
        )
    )
    record = result.scalar_one_or_none()
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Saqlangan manzil topilmadi.",
        )

    if payload.dealStatus is not None:
        valid_statuses = ("reviewing", "negotiating", "selected", "rejected")
        if payload.dealStatus not in valid_statuses:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Noto‘g‘ri dealStatus qiymati.",
            )
        record.deal_status = payload.dealStatus
    if "askingRentSqmUsd" in payload.model_fields_set:
        record.asking_rent_sqm_usd = payload.askingRentSqmUsd
    if "note" in payload.model_fields_set:
        record.note = payload.note.strip() if payload.note else None

    await db.commit()
    await db.refresh(record)
    return _to_response(record)


@router.delete("/{location_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_saved_location(
    location_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_app_db),
):
    """Deletes a saved location belonging to the authenticated user."""
    result = await db.execute(
        select(SavedLocationRecord).where(
            SavedLocationRecord.id == location_id,
            SavedLocationRecord.user_id == current_user.id,
        )
    )
    record = result.scalar_one_or_none()
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Saqlangan manzil topilmadi.",
        )
    await db.delete(record)
    await db.commit()
    return None

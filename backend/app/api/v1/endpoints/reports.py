import json
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_app_db, get_db
from app.core.security import get_current_user, get_optional_user
from app.models.app_models import AuditReportRecord, User
from app.models.schemas import (
    AnalysisContext,
    AnchorInfo,
    CompetitorDetail,
    Coordinates,
    FactorsBreakdown,
    NearestMetroInfo,
    ReportRequest,
    ReportResponse,
    ReportSummaryItem,
)
from app.services.score_engine import MakonScoreEngine
from app.services.spatial_query import SpatialQueryService

router = APIRouter()


@router.post("/audit", response_model=ReportResponse)
async def generate_audit_report(
    request: ReportRequest,
    db: Optional[AsyncSession] = Depends(get_db),
    app_db: AsyncSession = Depends(get_app_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """
    Generates and persists a permanent, shareable Commercial Feasibility Audit report.
    Supports both server-side PostGIS calculation and enriched client Live-OSM snapshots.
    """
    report_id = f"MKN-{uuid.uuid4().hex[:8].upper()}"
    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    share_path = f"/report/{report_id}"

    # If frontend passes an enriched Live-OSM + Huff + Unit-Economics snapshot, validate and store it
    if request.client_snapshot:
        snap = request.client_snapshot
        try:
            report_payload = ReportResponse(
                report_id=report_id,
                generated_at=generated_at,
                target_location=Coordinates(
                    latitude=request.latitude,
                    longitude=request.longitude,
                ),
                business_name=snap.get("business_name") or request.business_name or "Yangi Tijoriy Nuqta",
                business_category=request.business_category.lower(),
                makon_score=float(snap["makon_score"]),
                status=str(snap["status"]),
                recommendation=str(snap["recommendation"]),
                risk_level=str(snap["risk_level"]),
                factors=FactorsBreakdown(**snap["factors"]),
                context=AnalysisContext(**snap["context"]),
                executive_summary=str(snap["executive_summary"]),
                swot_analysis=snap["swot_analysis"],
                share_path=share_path,
            )
        except Exception:
            report_payload = None
    else:
        report_payload = None

    if report_payload is None:
        lat = request.latitude
        lon = request.longitude
        radius = request.radius_meters
        category = request.business_category.lower()

        transit_items = await SpatialQueryService.get_nearby_transit(
            db, lat, lon, radius_meters=min(800.0, radius * 1.2)
        )
        anchor_items = await SpatialQueryService.get_nearby_anchors(db, lat, lon, radius_meters=800.0)
        competitors = await SpatialQueryService.get_nearby_competitors(
            db, lat, lon, category=category, radius_meters=max(400.0, float(radius))
        )
        residential_items = await SpatialQueryService.get_nearby_residential(
            db, lat, lon, radius_meters=600.0
        )

        makon_score, score_status, factors = MakonScoreEngine.compute_makon_score(
            transit_items=transit_items,
            anchor_items=anchor_items,
            competitor_items=competitors,
            residential_items=residential_items,
        )

        if makon_score >= 80.0:
            risk_level = "PAST XAVF / YUQORI RENTABELLIK"
            recommendation = (
                "Loyiha uchun tavsiya etiladi. Joylashuv yuqori tranzit va barqaror iste'molchi oqimiga ega."
            )
        elif makon_score >= 50.0:
            risk_level = "O'RTACHA XAVF"
            recommendation = (
                "Shartli tavsiya etiladi. Raqobatchilar bilan to'g'ridan-to'g'ri narx yoki assortiment "
                "bo'yicha differentsiatsiya talab etiladi."
            )
        else:
            risk_level = "YUQORI XAVF"
            recommendation = (
                "Tavsiya etilmaydi. Piyodalar oqimi yetarli emas yoki hudud toifadagi raqobatchilar bilan to'yingan."
            )

        nearest_metro = None
        if transit_items:
            first_metro = transit_items[0]
            nearest_metro = NearestMetroInfo(
                name=first_metro["name"],
                distance_meters=round(first_metro.get("distance_meters", 0.0), 1),
                line_name=first_metro.get("line_name"),
                passenger_flow_score=first_metro.get("passenger_flow_score", 50),
            )

        units = sum([int(r.get("units_count", 0)) for r in residential_items])
        estimated_households = max(350, int(units * 1.2) + int((radius / 500.0) * 450))

        swot = {
            "strengths": [
                f"Tranzit qulayligi indeksi: {factors.transit_score}/100",
                f"Asosiy tortish markazlari (Anchors): {len(anchor_items)} ta obyekt 800m masofada",
                f"Hududiy iste'molchilar qamrovi: ~{estimated_households} xonadon",
            ],
            "weaknesses": [
                f"To'g'ridan-to'g'ri raqobatchilar: {len(competitors)} ta nuqta {radius}m radiusda"
                if competitors
                else "Yaqin atrofda toifadosh kuchli brendlar yo'qligi sababli birlamchi marketing talab etiladi"
            ],
            "opportunities": [
                "Zamonaviy turar-joy massivlaridan yangi aholi oqimi",
                "Tranzit yo'nalishlaridan har kungi doimiy o'tuvchi mijozlar oqimi",
            ],
            "threats": [
                "Tijoriy ijara stavkalarining o'sishi",
                "Yaqin radiusda yangi yirik tarmoqli o'yinchilarning kirib kelish xavfi",
            ],
        }

        summary = (
            f"Tanlangan {request.business_name} ({category.capitalize()}) loyihasi uchun "
            f"[{lat:.4f}, {lon:.4f}] koordinatalari bo'yicha MakonScore indeksi {makon_score}/100 "
            f"('{score_status}') deb baholandi. {recommendation}"
        )

        report_payload = ReportResponse(
            report_id=report_id,
            generated_at=generated_at,
            target_location=Coordinates(latitude=lat, longitude=lon),
            business_name=request.business_name or "Yangi Tijoriy Nuqta",
            business_category=category,
            makon_score=makon_score,
            status=score_status,
            recommendation=recommendation,
            risk_level=risk_level,
            factors=factors,
            context=AnalysisContext(
                direct_competitors_count=len(competitors),
                nearest_competitor_meters=competitors[0]["distance_meters"] if competitors else None,
                competitors=[
                    CompetitorDetail(
                        name=c["name"],
                        brand=c.get("brand"),
                        category=c["category"],
                        distance_meters=c["distance_meters"],
                    )
                    for c in competitors[:6]
                ],
                nearest_metro=nearest_metro,
                major_anchors=[
                    AnchorInfo(
                        name=a["name"],
                        category=a["category"],
                        distance_meters=a["distance_meters"],
                    )
                    for a in anchor_items[:6]
                ],
                estimated_households=estimated_households,
                commercial_density_label="Yuqori" if len(competitors) >= 3 else "O'rtacha",
            ),
            executive_summary=summary,
            swot_analysis=swot,
            share_path=share_path,
        )

    # Persist to application DB so /report/{report_id} is permanently shareable
    record = AuditReportRecord(
        report_id=report_id,
        user_id=current_user.id if current_user else None,
        business_name=report_payload.business_name,
        business_category=report_payload.business_category,
        latitude=report_payload.target_location.latitude,
        longitude=report_payload.target_location.longitude,
        radius_meters=request.radius_meters,
        makon_score=report_payload.makon_score,
        status=report_payload.status,
        payload_json=report_payload.model_dump_json(),
    )
    app_db.add(record)
    await app_db.commit()

    return report_payload


@router.get("", response_model=List[ReportSummaryItem])
async def list_my_reports(
    current_user: User = Depends(get_current_user),
    app_db: AsyncSession = Depends(get_app_db),
):
    """Lists recent audit reports created by the authenticated user."""
    result = await app_db.execute(
        select(AuditReportRecord)
        .where(AuditReportRecord.user_id == current_user.id)
        .order_by(desc(AuditReportRecord.created_at))
        .limit(30)
    )
    rows = result.scalars().all()
    return [
        ReportSummaryItem(
            report_id=r.report_id,
            business_name=r.business_name,
            business_category=r.business_category,
            makon_score=r.makon_score,
            status=r.status,
            latitude=r.latitude,
            longitude=r.longitude,
            created_at=r.created_at.isoformat() if r.created_at else "",
            share_path=f"/report/{r.report_id}",
        )
        for r in rows
    ]


@router.get("/{report_id}", response_model=ReportResponse)
async def get_shared_report(
    report_id: str,
    app_db: AsyncSession = Depends(get_app_db),
):
    """Public shareable endpoint for viewing a persisted MakonSense Audit Report."""
    normalized_id = report_id.strip().upper()
    result = await app_db.execute(
        select(AuditReportRecord).where(AuditReportRecord.report_id == normalized_id)
    )
    record = result.scalar_one_or_none()
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Audit hisoboti topilmadi yoki muddati tugagan.",
        )

    data = json.loads(record.payload_json)
    data.setdefault("share_path", f"/report/{record.report_id}")
    return ReportResponse(**data)

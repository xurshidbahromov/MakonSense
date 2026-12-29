from fastapi import APIRouter
from app.models.schemas import (
    AiConsultRequest,
    AiConsultResponse,
    AiSpotFinderRequest,
    AiSpotFinderResponse,
    AiVisionAuditRequest,
    AiVisionAuditResponse,
)
from app.services.ai_advisor_service import (
    audit_storefront_vision,
    consult_makon_ai,
    find_top_city_spots,
)

router = APIRouter()


@router.post("/consult", response_model=AiConsultResponse)
async def ai_spatial_consultant(payload: AiConsultRequest):
    """
    MakonAI Strategic Consultant endpoint.
    Answers founder questions grounded in the selected coordinate's real OSM, Huff, and Unit-Economics data.
    """
    result = await consult_makon_ai(
        question=payload.question,
        location_context=payload.location_context,
        history=[{"role": m.role, "content": m.content} for m in payload.history],
    )
    return AiConsultResponse(**result)


@router.post("/find-spots", response_model=AiSpotFinderResponse)
async def ai_agentic_spot_finder(payload: AiSpotFinderRequest):
    """
    MakonAI 2.0 Agentic City Finder.
    Parses natural-language Uzbek/Russian/English site-selection criteria and returns ranked map candidates.
    """
    result = await find_top_city_spots(
        query=payload.query,
        default_category=payload.default_category,
        radius_meters=payload.radius_meters,
        limit=payload.limit,
    )
    return AiSpotFinderResponse(**result)


@router.post("/vision-audit", response_model=AiVisionAuditResponse)
async def ai_storefront_vision_audit(payload: AiVisionAuditRequest):
    """
    MakonAI 2.0 Storefront & Satellite Vision Audit.
    Uses Gemini Multimodal Vision when GEMINI_API_KEY is active, with transparent spatial-checklist fallback.
    """
    result = await audit_storefront_vision(
        image_base64=payload.image_base64,
        mime_type=payload.mime_type,
        notes=payload.notes,
        location_context=payload.location_context,
    )
    return AiVisionAuditResponse(**result)

from fastapi import APIRouter
from app.models.schemas import AiConsultRequest, AiConsultResponse
from app.services.ai_advisor_service import consult_makon_ai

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

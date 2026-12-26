import uuid
from typing import List
from fastapi import APIRouter, BackgroundTasks, Depends, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_app_db
from app.core.security import get_current_user
from app.models.app_models import LeadRecord, User
from app.models.schemas import LeadCreateRequest, LeadResponse
from app.services.telegram_notifier import send_telegram_alert

router = APIRouter()


@router.post("", response_model=LeadResponse, status_code=status.HTTP_201_CREATED)
async def create_lead(
    payload: LeadCreateRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_app_db),
):
    """Captures a B2B Demo, Enterprise Inquiry, or Custom Audit request and notifies Telegram."""
    lead_id = f"LD-{uuid.uuid4().hex[:8].upper()}"

    record = LeadRecord(
        id=lead_id,
        name=payload.name.strip(),
        phone=payload.phone.strip(),
        company_name=payload.company_name.strip() if payload.company_name else None,
        business_category=payload.business_category.strip().lower(),
        city=payload.city.strip(),
        plan_interest=payload.plan_interest.strip().lower(),
        message=payload.message.strip() if payload.message else None,
        source=payload.source.strip(),
        status="new",
    )
    db.add(record)
    await db.commit()
    await db.refresh(record)

    alert_text = (
        f"🚀 <b>Yangi B2B So‘rov — MakonSense</b>\n"
        f"ID: <code>{lead_id}</code>\n"
        f"Ism: <b>{record.name}</b>\n"
        f"Telefon: <code>{record.phone}</code>\n"
        f"Kompaniya: {record.company_name or 'Ko‘rsatilmagan'}\n"
        f"Soha: {record.business_category} | Shahar: {record.city}\n"
        f"Tarif: <b>{record.plan_interest}</b>\n"
        f"Izoh: {record.message or '—'}"
    )
    background_tasks.add_task(send_telegram_alert, alert_text)

    return LeadResponse(
        id=record.id,
        name=record.name,
        phone=record.phone,
        company_name=record.company_name,
        business_category=record.business_category,
        city=record.city,
        plan_interest=record.plan_interest,
        status=record.status,
        created_at=record.created_at.isoformat() if record.created_at else "",
        confirmation_message=(
            "So‘rovingiz qabul qilindi! MakonSense eksperti 15 daqiqa ichida "
            "siz bilan bog‘lanib, shaxsiy demo va tahlilni taqdim etadi."
        ),
    )


@router.get("", response_model=List[LeadResponse])
async def list_leads(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_app_db),
):
    """Returns captured B2B leads (authenticated)."""
    result = await db.execute(
        select(LeadRecord).order_by(desc(LeadRecord.created_at)).limit(100)
    )
    rows = result.scalars().all()
    return [
        LeadResponse(
            id=r.id,
            name=r.name,
            phone=r.phone,
            company_name=r.company_name,
            business_category=r.business_category,
            city=r.city,
            plan_interest=r.plan_interest,
            status=r.status,
            created_at=r.created_at.isoformat() if r.created_at else "",
            confirmation_message="",
        )
        for r in rows
    ]

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.endpoints.auth import is_admin_user
from app.core.database import get_app_db
from app.core.security import get_current_user
from app.models.app_models import (
    AuditReportRecord,
    LeadRecord,
    OsmCacheEntry,
    PaymentOrderRecord,
    SavedLocationRecord,
    User,
)

router = APIRouter()


async def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Enforces Founder Admin access via user.role == 'admin' or ADMIN_IDENTIFIERS."""
    if not is_admin_user(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin paneliga kirish huquqi yo‘q.",
        )
    return current_user


class LeadStatusPatch(BaseModel):
    status: str = Field(..., pattern="^(new|contacted|pilot|won|lost)$")


class UserPlanPatch(BaseModel):
    plan: str = Field(..., pattern="^(free|pro|enterprise)$")


@router.get("/overview")
async def admin_overview(
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_app_db),
) -> Dict[str, Any]:
    """Aggregated founder KPIs across users, revenue, leads, reports, and spatial cache."""
    total_users = (await db.execute(select(func.count(User.id)))).scalar() or 0
    pro_users = (
        await db.execute(select(func.count(User.id)).where(User.plan == "pro"))
    ).scalar() or 0
    enterprise_users = (
        await db.execute(select(func.count(User.id)).where(User.plan == "enterprise"))
    ).scalar() or 0

    total_leads = (await db.execute(select(func.count(LeadRecord.id)))).scalar() or 0
    new_leads = (
        await db.execute(select(func.count(LeadRecord.id)).where(LeadRecord.status == "new"))
    ).scalar() or 0

    total_orders = (await db.execute(select(func.count(PaymentOrderRecord.order_id)))).scalar() or 0
    paid_orders = (
        await db.execute(
            select(func.count(PaymentOrderRecord.order_id)).where(
                PaymentOrderRecord.status == "paid"
            )
        )
    ).scalar() or 0
    pending_orders = (
        await db.execute(
            select(func.count(PaymentOrderRecord.order_id)).where(
                PaymentOrderRecord.status == "pending"
            )
        )
    ).scalar() or 0
    total_revenue_uzs = (
        await db.execute(
            select(func.coalesce(func.sum(PaymentOrderRecord.amount_uzs), 0)).where(
                PaymentOrderRecord.status == "paid"
            )
        )
    ).scalar() or 0

    total_saved_locations = (
        await db.execute(select(func.count(SavedLocationRecord.id)))
    ).scalar() or 0
    total_audit_reports = (
        await db.execute(select(func.count(AuditReportRecord.report_id)))
    ).scalar() or 0
    osm_cache_entries = (
        await db.execute(select(func.count(OsmCacheEntry.cache_key)))
    ).scalar() or 0

    # Top districts from saved locations
    district_rows = (
        await db.execute(
            select(SavedLocationRecord.district, func.count(SavedLocationRecord.id).label("cnt"))
            .group_by(SavedLocationRecord.district)
            .order_by(desc("cnt"))
            .limit(5)
        )
    ).all()
    top_districts = [{"district": row[0], "count": int(row[1])} for row in district_rows]

    # Category breakdown across registered users
    cat_rows = (
        await db.execute(
            select(User.business_category, func.count(User.id).label("cnt"))
            .group_by(User.business_category)
            .order_by(desc("cnt"))
        )
    ).all()
    category_breakdown = [{"category": row[0], "count": int(row[1])} for row in cat_rows]

    return {
        "kpis": {
            "total_users": int(total_users),
            "pro_users": int(pro_users),
            "enterprise_users": int(enterprise_users),
            "total_leads": int(total_leads),
            "new_leads": int(new_leads),
            "total_orders": int(total_orders),
            "paid_orders": int(paid_orders),
            "pending_orders": int(pending_orders),
            "total_revenue_uzs": int(total_revenue_uzs),
            "total_saved_locations": int(total_saved_locations),
            "total_audit_reports": int(total_audit_reports),
            "osm_cache_entries": int(osm_cache_entries),
        },
        "top_districts": top_districts,
        "category_breakdown": category_breakdown,
    }


@router.get("/leads")
async def admin_list_leads(
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_app_db),
) -> List[Dict[str, Any]]:
    rows = (
        await db.execute(select(LeadRecord).order_by(desc(LeadRecord.created_at)).limit(100))
    ).scalars().all()
    return [
        {
            "id": r.id,
            "name": r.name,
            "phone": r.phone,
            "company_name": r.company_name,
            "business_category": r.business_category,
            "city": r.city,
            "plan_interest": r.plan_interest,
            "message": r.message,
            "source": r.source,
            "status": r.status,
            "created_at": r.created_at.isoformat() if r.created_at else "",
        }
        for r in rows
    ]


@router.patch("/leads/{lead_id}")
async def admin_update_lead_status(
    lead_id: str,
    payload: LeadStatusPatch,
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_app_db),
) -> Dict[str, Any]:
    lead = await db.get(LeadRecord, lead_id)
    if lead is None:
        raise HTTPException(status_code=404, detail="Lead topilmadi.")
    lead.status = payload.status
    await db.commit()
    return {"id": lead.id, "status": lead.status}


@router.get("/orders")
async def admin_list_orders(
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_app_db),
) -> List[Dict[str, Any]]:
    rows = (
        await db.execute(
            select(PaymentOrderRecord).order_by(desc(PaymentOrderRecord.created_at)).limit(100)
        )
    ).scalars().all()
    return [
        {
            "order_id": r.order_id,
            "user_id": r.user_id,
            "plan_id": r.plan_id,
            "provider": r.provider,
            "amount_uzs": r.amount_uzs,
            "amount_usd": r.amount_usd,
            "status": r.status,
            "payer_name": r.payer_name,
            "payer_phone": r.payer_phone,
            "target_report_id": r.target_report_id,
            "created_at": r.created_at.isoformat() if r.created_at else "",
            "paid_at": r.paid_at.isoformat() if r.paid_at else None,
        }
        for r in rows
    ]


@router.post("/orders/{order_id}/mark-paid")
async def admin_mark_order_paid(
    order_id: str,
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_app_db),
) -> Dict[str, Any]:
    """Marks a bank-invoice or verified Click/Payme order as paid and upgrades the user's plan."""
    order = await db.get(PaymentOrderRecord, order_id)
    if order is None:
        raise HTTPException(status_code=404, detail="Buyurtma topilmadi.")

    if order.status != "paid":
        order.status = "paid"
        order.paid_at = datetime.now(timezone.utc)

    upgraded_plan: Optional[str] = None
    if order.user_id:
        user = await db.get(User, order.user_id)
        if user is not None:
            if order.plan_id == "enterprise":
                user.plan = "enterprise"
            elif order.plan_id in ("pro_monthly", "pro_annual"):
                user.plan = "pro"
            upgraded_plan = user.plan

    await db.commit()
    return {
        "order_id": order.order_id,
        "status": order.status,
        "upgraded_user_plan": upgraded_plan,
    }


@router.get("/users")
async def admin_list_users(
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_app_db),
) -> List[Dict[str, Any]]:
    rows = (
        await db.execute(select(User).order_by(desc(User.created_at)).limit(100))
    ).scalars().all()
    return [
        {
            "id": u.id,
            "name": u.name,
            "emailOrPhone": u.email_or_phone,
            "businessCategory": u.business_category,
            "role": u.role,
            "plan": u.plan,
            "createdAt": u.created_at.isoformat() if u.created_at else "",
        }
        for u in rows
    ]


@router.patch("/users/{user_id}/plan")
async def admin_update_user_plan(
    user_id: str,
    payload: UserPlanPatch,
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_app_db),
) -> Dict[str, Any]:
    """Quickly activate or revoke Pro/Enterprise access for pilot customers."""
    user = await db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="Foydalanuvchi topilmadi.")
    user.plan = payload.plan
    await db.commit()
    return {"id": user.id, "plan": user.plan}

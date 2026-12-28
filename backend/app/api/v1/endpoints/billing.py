import hmac
import uuid
from datetime import datetime, timezone
from typing import Dict, List, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_app_db
from app.core.security import get_current_user, get_optional_user
from app.models.app_models import PaymentOrderRecord, User
from app.models.schemas import (
    CheckoutRequest,
    CheckoutResponse,
    OrderConfirmResponse,
    PricingPlanInfo,
)
from app.services.telegram_notifier import send_telegram_alert

router = APIRouter()

PRICING_CATALOG: Dict[str, PricingPlanInfo] = {
    "audit_single": PricingPlanInfo(
        id="audit_single",
        name="Pay-per-Report (1 ta Audit)",
        badge="Yakka tadbirkorlar uchun",
        price_uzs=390000,
        price_usd=30.0,
        billing_cycle="one_time",
        description="Bitta aniq nuqta uchun to‘liq 5-bo‘limli PDF Audit, SWOT va investorlar uchun ochiq havola.",
        features=[
            "1 ta tanlangan lokatsiya bo‘yicha to‘liq B2B PDF Audit",
            "Real OpenStreetMap raqobatchilar & Huff bozor ulushi",
            "Break-Even (zararsizlik) & 3-ssenariyli ROI prognozi",
            "Investor/sherik uchun doimiy ulashiladigan /report havolasi",
        ],
    ),
    "pro_monthly": PricingPlanInfo(
        id="pro_monthly",
        name="Pro B2B SaaS",
        badge="Eng ommabop",
        price_uzs=3750000,
        price_usd=290.0,
        billing_cycle="monthly",
        description="Tarmoqlar, rieltorlar va tadbirkorlar uchun cheksiz qidiruv, A/B taqqoslash va cheksiz auditlar.",
        features=[
            "Cheksiz nuqta skanerlash va real OSM raqobat radari",
            "Cheksiz B2B PDF Audit va /report ulashish havolalari",
            "16-vektorli 'Bo‘sh Bozor' (White-Space) optimal nuqta qidiruvi",
            "Bulutda saqlangan lokatsiyalar va A/B taqqoslash portfeli",
            "Tezkor Telegram ekspert yordami",
        ],
    ),
    "pro_annual": PricingPlanInfo(
        id="pro_annual",
        name="Pro B2B SaaS (Yillik -20%)",
        badge="20% tejash",
        price_uzs=36000000,
        price_usd=2784.0,
        billing_cycle="annual",
        description="Yillik to‘lovda oyiga $232 — kengayayotgan retail va kafe tarmoqlari uchun maksimal foyda.",
        features=[
            "Pro B2B SaaS ning barcha imkoniyatlari",
            "Yillik 20% chegirma (2 oy bepul)",
            "5 nafargacha jamoa a‘zosi uchun kirish",
            "Shaxsiy onboarding va hududiy kalibrlash",
        ],
    ),
    "enterprise": PricingPlanInfo(
        id="enterprise",
        name="Enterprise & B2G",
        badge="Yirik tarmoqlar va Developerlar",
        price_uzs=0,
        price_usd=0.0,
        billing_cycle="custom",
        description="Developerlar, banklar, chakana tarmoqlar va davlat tashkilotlari uchun yopiq server va API integratsiya.",
        features=[
            "Shaxsiy PostGIS server va ichki CRM/ERP API integratsiya",
            "14 ta viloyat bo‘yicha kengaytirilgan tijoriy ijara va trafik qatlamlari",
            "Master-plan va filial tarmog‘i kannibalizatsiya modellashtirish",
            "Shartnoma (B2B hisob-faktura) va SLA 99.9% kafolati",
        ],
    ),
}


@router.get("/plans", response_model=List[PricingPlanInfo])
async def list_pricing_plans():
    """Returns active MakonSense SaaS & Pay-per-Report pricing plans."""
    return list(PRICING_CATALOG.values())


@router.post("/checkout", response_model=CheckoutResponse, status_code=status.HTTP_201_CREATED)
async def create_checkout_order(
    payload: CheckoutRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_app_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """
    Creates a payment order for Click, Payme, Uzum Bank, or B2B Invoice.
    Notifies founder via Telegram and returns order reference + sandbox confirmation capability.
    """
    plan = PRICING_CATALOG.get(payload.plan_id)
    if plan is None or plan.id == "enterprise":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Noto‘g‘ri tarif tanlandi. Enterprise uchun B2B demo so‘rovi yuboring.",
        )

    provider = payload.provider.lower()
    if provider not in ("click", "payme", "uzum", "invoice"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="To‘lov tizimi faqat click, payme, uzum yoki invoice bo‘lishi kerak.",
        )

    order_id = f"ORD-{uuid.uuid4().hex[:8].upper()}"
    order = PaymentOrderRecord(
        order_id=order_id,
        user_id=current_user.id if current_user else None,
        plan_id=plan.id,
        provider=provider,
        amount_uzs=plan.price_uzs,
        amount_usd=plan.price_usd,
        status="pending",
        payer_name=(payload.payer_name or (current_user.name if current_user else "Mijoz")).strip(),
        payer_phone=(
            payload.payer_phone
            or (current_user.email_or_phone if current_user else "")
        ).strip(),
        target_report_id=payload.target_report_id,
    )
    db.add(order)
    await db.commit()
    await db.refresh(order)

    alert_text = (
        f"💳 <b>Yangi To‘lov Buyurtmasi — MakonSense</b>\n"
        f"Order: <code>{order_id}</code>\n"
        f"Tarif: <b>{plan.name}</b>\n"
        f"Summa: <b>{plan.price_uzs:,} UZS</b> (${plan.price_usd:.0f})\n"
        f"Tizim: <b>{provider.upper()}</b>\n"
        f"Mijoz: {order.payer_name} ({order.payer_phone or '—'})"
    )
    background_tasks.add_task(send_telegram_alert, alert_text)

    instructions_map = {
        "click": f"Click ilovasida {order_id} raqamli to‘lovni tasdiqlang yoki quyidagi tezkor tasdiqlash tugmasini bosing.",
        "payme": f"Payme orqali {plan.price_uzs:,} so‘m to‘lov tayyorlandi (Order: {order_id}).",
        "uzum": f"Uzum Bank / Nasiya orqali {plan.price_uzs:,} so‘m hisob tayyorlandi (Order: {order_id}).",
        "invoice": f"B2B Hisob-faktura ({order_id}) shakllantirildi. Menejerimiz Didox/Faktura orqali hujjatni yuboradi.",
    }

    sandbox_confirm_allowed = settings.ENV != "production" or settings.ALLOW_SANDBOX_PAYMENT_CONFIRM

    return CheckoutResponse(
        order_id=order.order_id,
        plan_id=order.plan_id,
        plan_name=plan.name,
        provider=order.provider,
        amount_uzs=order.amount_uzs,
        amount_usd=order.amount_usd,
        status=order.status,
        payment_instructions=instructions_map[provider],
        can_instant_confirm=sandbox_confirm_allowed,
    )


@router.post("/orders/{order_id}/confirm", response_model=OrderConfirmResponse)
async def confirm_order(
    order_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_app_db),
    current_user: Optional[User] = Depends(get_optional_user),
    x_makon_webhook_secret: Optional[str] = Header(default=None),
):
    """
    Confirms a payment order.
    - In production, requires a verified `X-Makon-Webhook-Secret` header matching `BILLING_WEBHOOK_SECRET`
      unless `ALLOW_SANDBOX_PAYMENT_CONFIRM=true` is explicitly enabled.
    - Idempotent: confirming an already-paid order returns its confirmed state without duplicate side effects.
    """
    sandbox_confirm_allowed = settings.ENV != "production" or settings.ALLOW_SANDBOX_PAYMENT_CONFIRM
    if not sandbox_confirm_allowed:
        expected = settings.BILLING_WEBHOOK_SECRET.strip()
        provided = (x_makon_webhook_secret or "").strip()
        if not expected or not provided or not hmac.compare_digest(provided, expected):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Production rejimida to‘lov faqat tasdiqlangan Payme/Click webhook orqali yopiladi.",
            )

    normalized_id = order_id.strip().upper()
    result = await db.execute(
        select(PaymentOrderRecord).where(PaymentOrderRecord.order_id == normalized_id)
    )
    order = result.scalar_one_or_none()
    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="To‘lov buyurtmasi topilmadi.",
        )

    already_paid = order.status == "paid"
    order.status = "paid"
    if order.paid_at is None:
        order.paid_at = datetime.now(timezone.utc)

    active_plan = "free"
    target_user_id = order.user_id or (current_user.id if current_user else None)
    if target_user_id:
        user_res = await db.execute(select(User).where(User.id == target_user_id))
        user = user_res.scalar_one_or_none()
        if user is not None:
            if order.plan_id in ("pro_monthly", "pro_annual"):
                user.plan = "pro"
            active_plan = user.plan
    elif order.plan_id in ("pro_monthly", "pro_annual"):
        active_plan = "pro"

    await db.commit()

    if not already_paid:
        background_tasks.add_task(
            send_telegram_alert,
            f"✅ <b>To‘lov Tasdiqlandi!</b>\nOrder: <code>{order.order_id}</code> | Tarif: <b>{order.plan_id}</b> | {order.amount_uzs:,} UZS",
        )

    return OrderConfirmResponse(
        order_id=order.order_id,
        status=order.status,
        plan_id=order.plan_id,
        active_user_plan=active_plan,
        unlocked_report_id=order.target_report_id,
        message="To‘lov muvaffaqiyatli tasdiqlandi! Barcha imkoniyatlar ochildi.",
    )


@router.get("/orders", response_model=List[CheckoutResponse])
async def list_my_orders(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_app_db),
):
    """Returns payment order history for the authenticated user."""
    result = await db.execute(
        select(PaymentOrderRecord)
        .where(PaymentOrderRecord.user_id == current_user.id)
        .order_by(desc(PaymentOrderRecord.created_at))
        .limit(30)
    )
    rows = result.scalars().all()
    return [
        CheckoutResponse(
            order_id=r.order_id,
            plan_id=r.plan_id,
            plan_name=PRICING_CATALOG.get(r.plan_id, PRICING_CATALOG["audit_single"]).name,
            provider=r.provider,
            amount_uzs=r.amount_uzs,
            amount_usd=r.amount_usd,
            status=r.status,
            payment_instructions="",
            can_instant_confirm=r.status == "pending",
        )
        for r in rows
    ]

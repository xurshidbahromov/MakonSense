from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import declarative_base

AppBase = declarative_base()


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(AppBase):
    __tablename__ = "users"

    id = Column(String(48), primary_key=True)
    name = Column(String(160), nullable=False)
    email_or_phone = Column(String(180), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    business_category = Column(String(64), default="cafe", nullable=False)
    role = Column(String(32), default="owner", nullable=False)  # owner | analyst | investor
    plan = Column(String(32), default="free", nullable=False)  # free | pro | enterprise
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class SavedLocationRecord(AppBase):
    __tablename__ = "saved_locations"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(48), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    district = Column(String(180), default="Toshkent sh.", nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    category = Column(String(64), default="cafe", nullable=False)
    radius_meters = Column(Integer, default=500, nullable=False)
    score = Column(Float, default=0.0, nullable=False)
    status = Column(String(80), default="O'RTACHA SALOHIYAT", nullable=False)
    deal_status = Column(String(32), default="reviewing", nullable=False)  # reviewing | negotiating | selected | rejected
    asking_rent_sqm_usd = Column(Float, nullable=True)
    note = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class AuditReportRecord(AppBase):
    __tablename__ = "audit_reports"

    report_id = Column(String(32), primary_key=True)
    user_id = Column(String(48), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    business_name = Column(String(255), nullable=False)
    business_category = Column(String(64), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    radius_meters = Column(Integer, default=500, nullable=False)
    makon_score = Column(Float, nullable=False)
    status = Column(String(80), nullable=False)
    payload_json = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class OsmCacheEntry(AppBase):
    __tablename__ = "osm_cache"

    cache_key = Column(String(160), primary_key=True)
    endpoint_type = Column(String(32), nullable=False, index=True)  # reverse | overpass | search
    payload_json = Column(Text, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class LeadRecord(AppBase):
    __tablename__ = "leads"

    id = Column(String(48), primary_key=True)
    name = Column(String(160), nullable=False)
    phone = Column(String(64), nullable=False, index=True)
    company_name = Column(String(180), nullable=True)
    business_category = Column(String(64), default="cafe", nullable=False)
    city = Column(String(100), default="Toshkent", nullable=False)
    plan_interest = Column(String(64), default="pro_monthly", nullable=False)
    message = Column(Text, nullable=True)
    source = Column(String(64), default="landing_demo", nullable=False)
    status = Column(String(32), default="new", nullable=False)  # new | contacted | won
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class PaymentOrderRecord(AppBase):
    __tablename__ = "payment_orders"

    order_id = Column(String(40), primary_key=True)
    user_id = Column(String(48), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    plan_id = Column(String(64), nullable=False)  # audit_single | pro_monthly | pro_annual | enterprise
    provider = Column(String(32), nullable=False)  # click | payme | uzum | invoice
    amount_uzs = Column(Integer, nullable=False)
    amount_usd = Column(Float, nullable=False)
    status = Column(String(32), default="pending", nullable=False)  # pending | paid | cancelled
    payer_name = Column(String(160), nullable=True)
    payer_phone = Column(String(64), nullable=True)
    target_report_id = Column(String(32), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    paid_at = Column(DateTime(timezone=True), nullable=True)

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class Coordinates(BaseModel):
    latitude: float = Field(..., ge=-90.0, le=90.0, description="Latitude coordinate")
    longitude: float = Field(..., ge=-180.0, le=180.0, description="Longitude coordinate")


class InspectRequest(BaseModel):
    latitude: float = Field(default=41.311081, ge=-90.0, le=90.0, description="Target Latitude")
    longitude: float = Field(default=69.240562, ge=-180.0, le=180.0, description="Target Longitude")
    radius_meters: int = Field(default=500, ge=100, le=5000, description="Inspection buffer radius in meters")
    business_category: str = Field(default="cafe", description="Category: cafe, pharmacy, supermarket, school, retail")


class FactorsBreakdown(BaseModel):
    transit_score: float = Field(..., description="Transit & Foot-traffic Score (0-100)")
    anchor_score: float = Field(..., description="Anchor Magnets Score (0-100)")
    competition_score: float = Field(..., description="Competition Density Factor (0-100)")
    residential_density_score: float = Field(..., description="Residential Foot-traffic Density (0-100)")


class NearestMetroInfo(BaseModel):
    name: str
    distance_meters: float
    line_name: Optional[str] = None
    passenger_flow_score: int = 50
    lat: Optional[float] = None
    lon: Optional[float] = None


class AnchorInfo(BaseModel):
    name: str
    category: str
    distance_meters: float
    lat: Optional[float] = None
    lon: Optional[float] = None


class CompetitorDetail(BaseModel):
    name: str
    brand: Optional[str] = None
    category: str
    distance_meters: float
    lat: Optional[float] = None
    lon: Optional[float] = None


class AnalysisContext(BaseModel):
    direct_competitors_count: int
    nearest_competitor_meters: Optional[float] = None
    competitors: List[CompetitorDetail] = Field(default_factory=list)
    nearest_metro: Optional[NearestMetroInfo] = None
    major_anchors: List[AnchorInfo] = Field(default_factory=list)
    estimated_households: int = 0
    commercial_density_label: str = "O'rtacha"
    location_label: Optional[str] = None
    district_name: Optional[str] = None
    region_name: Optional[str] = None
    street_address: Optional[str] = None
    mahalla_name: Optional[str] = None
    bus_stops_count: Optional[int] = None
    scanned_objects_count: Optional[int] = None
    is_live_osm: Optional[bool] = None
    financials: Optional[Dict[str, Any]] = None
    hourly_traffic: Optional[List[Dict[str, Any]]] = None


class InspectResponse(BaseModel):
    coordinates: Coordinates
    business_category: str
    radius_meters: int
    makon_score: float = Field(..., ge=0.0, le=100.0, description="MakonScore Commercial Rating (0 - 100)")
    status: str = Field(..., description="Evaluation: YUQORI SALOHIYAT, O'RTACHA SALOHIYAT, or PAST SALOHIYAT")
    factors: FactorsBreakdown
    context: AnalysisContext


class POIItem(BaseModel):
    id: int
    name: str
    category: str
    sub_category: Optional[str] = None
    brand: Optional[str] = None
    address: Optional[str] = None
    latitude: float
    longitude: float


class HexagonFeature(BaseModel):
    id: str
    coordinates: List[List[float]]
    center: List[float]
    score: float
    tier: str  # 'high', 'medium', 'low'


# ============================
# Auth & User Schemas
# ============================

class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=160)
    email_or_phone: str = Field(..., min_length=4, max_length=180)
    password: str = Field(..., min_length=6, max_length=128)
    business_category: str = Field(default="cafe", max_length=64)
    role: str = Field(default="owner", max_length=32)


class LoginRequest(BaseModel):
    email_or_phone: str = Field(..., min_length=4, max_length=180)
    password: str = Field(..., min_length=6, max_length=128)


class UserProfileResponse(BaseModel):
    id: str
    name: str
    emailOrPhone: str
    businessCategory: str
    role: str
    plan: str
    isAdmin: bool = False
    createdAt: str


class AuthResponse(BaseModel):
    user: UserProfileResponse
    access_token: str
    token_type: str = "bearer"


# ============================
# Saved Locations Schemas
# ============================

class SavedLocationCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    district: str = Field(default="Toshkent sh.", max_length=180)
    coordinates: Coordinates
    category: str = Field(default="cafe", max_length=64)
    radiusMeters: int = Field(default=500, ge=100, le=5000)
    score: float = Field(default=0.0, ge=0.0, le=100.0)
    status: str = Field(default="O'RTACHA SALOHIYAT", max_length=80)


class SavedLocationMetaUpdate(BaseModel):
    dealStatus: Optional[str] = None
    askingRentSqmUsd: Optional[float] = None
    note: Optional[str] = Field(default=None, max_length=1000)


class SavedLocationResponse(BaseModel):
    id: str
    name: str
    district: str
    coordinates: Coordinates
    category: str
    radiusMeters: int
    score: float
    status: str
    savedAt: str
    dealStatus: str = "reviewing"
    askingRentSqmUsd: Optional[float] = None
    note: Optional[str] = None


# ============================
# Audit Reports Schemas
# ============================

class ReportRequest(BaseModel):
    latitude: float
    longitude: float
    business_category: str
    business_name: Optional[str] = "Yangi Tijoriy Nuqta"
    radius_meters: int = 500
    requested_by: Optional[str] = "Tijoriy Mijoz"
    # Optional client-enriched report snapshot (includes Live OSM + Huff + Unit-Econ)
    client_snapshot: Optional[Dict[str, Any]] = None


class ReportResponse(BaseModel):
    report_id: str
    generated_at: str
    target_location: Coordinates
    business_name: str
    business_category: str
    makon_score: float
    status: str
    recommendation: str
    risk_level: str
    factors: FactorsBreakdown
    context: AnalysisContext
    executive_summary: str
    swot_analysis: Dict[str, Any]
    share_path: Optional[str] = None


class ReportSummaryItem(BaseModel):
    report_id: str
    business_name: str
    business_category: str
    makon_score: float
    status: str
    latitude: float
    longitude: float
    created_at: str
    share_path: str


# ============================
# Spatial OSM Proxy Schemas
# ============================

class OverpassScanRequest(BaseModel):
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    radius_meters: int = Field(default=500, ge=200, le=1500)


class IsochroneRequest(BaseModel):
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    radius_meters: int = Field(default=500, ge=200, le=1500)
    profile: str = Field(default="foot", pattern="^(foot|driving)$")


# ============================
# Leads & B2B Demo Schemas
# ============================

class LeadCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=160)
    phone: str = Field(..., min_length=7, max_length=64)
    company_name: Optional[str] = Field(default=None, max_length=180)
    business_category: str = Field(default="cafe", max_length=64)
    city: str = Field(default="Toshkent", max_length=100)
    plan_interest: str = Field(default="pro_monthly", max_length=64)
    message: Optional[str] = Field(default=None, max_length=1200)
    source: str = Field(default="landing_demo", max_length=64)


class LeadResponse(BaseModel):
    id: str
    name: str
    phone: str
    company_name: Optional[str] = None
    business_category: str
    city: str
    plan_interest: str
    status: str
    created_at: str
    confirmation_message: str


# ============================
# Billing & Checkout Schemas
# ============================

class PricingPlanInfo(BaseModel):
    id: str
    name: str
    badge: str
    price_uzs: int
    price_usd: float
    billing_cycle: str  # one_time | monthly | annual | custom
    description: str
    features: List[str]


class CheckoutRequest(BaseModel):
    plan_id: str = Field(..., max_length=64)
    provider: str = Field(default="click", max_length=32)  # click | payme | uzum | invoice
    payer_name: Optional[str] = Field(default=None, max_length=160)
    payer_phone: Optional[str] = Field(default=None, max_length=64)
    target_report_id: Optional[str] = Field(default=None, max_length=32)


class CheckoutResponse(BaseModel):
    order_id: str
    plan_id: str
    plan_name: str
    provider: str
    amount_uzs: int
    amount_usd: float
    status: str
    payment_instructions: str
    can_instant_confirm: bool = True


class OrderConfirmResponse(BaseModel):
    order_id: str
    status: str
    plan_id: str
    active_user_plan: str
    unlocked_report_id: Optional[str] = None
    message: str


# ============================
# MakonAI Strategic Consultant Schemas
# ============================

class AiChatMessage(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str = Field(..., min_length=1, max_length=2000)


class AiConsultRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=1000)
    location_context: Dict[str, Any] = Field(default_factory=dict)
    history: List[AiChatMessage] = Field(default_factory=list)


class AiConsultResponse(BaseModel):
    answer: str
    ai_mode: str
    suggested_followups: List[str] = Field(default_factory=list)


class AiSpotFinderRequest(BaseModel):
    query: str = Field(..., min_length=3, max_length=600)
    default_category: str = Field(default="cafe", max_length=64)
    radius_meters: int = Field(default=500, ge=250, le=1500)
    limit: int = Field(default=5, ge=1, le=8)


class SpotCandidateItem(BaseModel):
    id: str
    name: str
    district: str
    region: str
    latitude: float
    longitude: float
    category: str
    score: float
    estimated_rent_sqm_usd: int
    monthly_revenue_range: str
    metro_name: Optional[str] = None
    metro_distance_m: Optional[int] = None
    competitors_level: str
    reason: str


class AiSpotFinderResponse(BaseModel):
    summary: str
    ai_mode: str
    parsed_filters: List[str] = Field(default_factory=list)
    detected_category: str
    spots: List[SpotCandidateItem] = Field(default_factory=list)


class AiVisionAuditRequest(BaseModel):
    image_base64: Optional[str] = Field(default=None, max_length=3_800_000)
    mime_type: str = Field(default="image/jpeg", max_length=64)
    notes: Optional[str] = Field(default=None, max_length=500)
    location_context: Dict[str, Any] = Field(default_factory=dict)


class AiVisionAuditResponse(BaseModel):
    ai_mode: str
    vision_active: bool
    overall_score: int
    visibility_score: int
    signage_score: int
    parking_access_score: int
    pedestrian_appeal_score: int
    verdict: str
    strengths: List[str] = Field(default_factory=list)
    risks: List[str] = Field(default_factory=list)
    action_items: List[str] = Field(default_factory=list)

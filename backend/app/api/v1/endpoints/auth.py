import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_app_db
from app.core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.models.app_models import User
from app.models.schemas import (
    AuthResponse,
    LoginRequest,
    RegisterRequest,
    UserProfileResponse,
)

router = APIRouter()


def _normalize_identifier(identifier: str) -> str:
    cleaned = identifier.strip()
    if "@" in cleaned:
        return cleaned.lower()
    # Normalize phone numbers by stripping spaces, dashes, parens
    return cleaned.replace(" ", "").replace("-", "").replace("(", "").replace(")", "")


def is_admin_user(user: User) -> bool:
    ident = (user.email_or_phone or "").strip().lower().replace(" ", "")
    return user.role == "admin" or ident in settings.admin_identifier_set


def _to_user_profile(user: User) -> UserProfileResponse:
    return UserProfileResponse(
        id=user.id,
        name=user.name,
        emailOrPhone=user.email_or_phone,
        businessCategory=user.business_category,
        role=user.role,
        plan=user.plan,
        isAdmin=is_admin_user(user),
        createdAt=user.created_at.isoformat() if user.created_at else "",
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def register_user(
    payload: RegisterRequest,
    db: AsyncSession = Depends(get_app_db),
):
    """Registers a new MakonSense account with scrypt password hashing & JWT token."""
    identifier = _normalize_identifier(payload.email_or_phone)

    existing = await db.execute(select(User).where(User.email_or_phone == identifier))
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Bu email yoki telefon raqami allaqachon ro'yxatdan o'tgan. Tizimga kiring.",
        )

    user = User(
        id=f"usr_{uuid.uuid4().hex[:12]}",
        name=payload.name.strip(),
        email_or_phone=identifier,
        password_hash=hash_password(payload.password),
        business_category=(payload.business_category or "cafe").strip().lower(),
        role=payload.role if payload.role in ("owner", "analyst", "investor") else "owner",
        plan="free",
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    token = create_access_token(subject=user.id, extra_claims={"role": user.role, "plan": user.plan})
    return AuthResponse(user=_to_user_profile(user), access_token=token)


@router.post("/login", response_model=AuthResponse)
async def login_user(
    payload: LoginRequest,
    db: AsyncSession = Depends(get_app_db),
):
    """Authenticates an existing user and issues a signed JWT access token."""
    identifier = _normalize_identifier(payload.email_or_phone)

    result = await db.execute(select(User).where(User.email_or_phone == identifier))
    user = result.scalar_one_or_none()

    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email/telefon yoki parol noto'g'ri.",
        )

    token = create_access_token(subject=user.id, extra_claims={"role": user.role, "plan": user.plan})
    return AuthResponse(user=_to_user_profile(user), access_token=token)


@router.get("/me", response_model=UserProfileResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    """Returns the currently authenticated user's profile."""
    return _to_user_profile(current_user)

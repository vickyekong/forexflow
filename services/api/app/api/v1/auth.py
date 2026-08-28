"""Authentication API routes."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import (
    create_access_token,
    create_refresh_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.models.schemas import OnboardingComplete, TokenResponse, UserLogin, UserRegister, UserResponse
from app.models.user import Subscription, User
from app.services.risk.manager import RiskManager

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(data: UserRegister, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(User).where(User.email == data.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        email=data.email,
        password_hash=hash_password(data.password),
        full_name=data.full_name,
    )
    db.add(user)
    await db.flush()

    subscription = Subscription(user_id=user.id, tier="free", status="trialing")
    db.add(subscription)
    await RiskManager(db).get_or_create_profile(user.id)
    await db.flush()

    return TokenResponse(
        access_token=create_access_token(user.id, user.role),
        refresh_token=create_refresh_token(user.id),
    )


@router.post("/login", response_model=TokenResponse)
async def login(data: UserLogin, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account deactivated")

    user.last_login_at = datetime.now(timezone.utc)
    await db.flush()

    return TokenResponse(
        access_token=create_access_token(user.id, user.role),
        refresh_token=create_refresh_token(user.id),
    )


@router.get("/me", response_model=UserResponse)
async def get_me(user: User = Depends(get_current_user)):
    return user


@router.post("/onboarding", response_model=UserResponse)
async def complete_onboarding(
    data: OnboardingComplete,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user.onboarding_completed = True
    mgr = RiskManager(db)
    profile = await mgr.get_or_create_profile(user.id)
    if data.risk_pct is not None:
        profile.max_risk_per_trade_pct = data.risk_pct
    if data.max_open_trades is not None:
        profile.max_open_trades = data.max_open_trades
    await db.flush()
    return user


@router.post("/demo", response_model=TokenResponse)
async def demo_login(db: AsyncSession = Depends(get_db)):
    """Create or login demo account for development."""
    email = "demo@forexflow.io"
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if not user:
        user = User(
            email=email,
            password_hash=hash_password("demo123456"),
            full_name="Demo Trader",
            is_verified=True,
            onboarding_completed=True,
        )
        db.add(user)
        await db.flush()
        db.add(Subscription(user_id=user.id, tier="pro", status="trialing"))
        await RiskManager(db).get_or_create_profile(user.id)
        await db.flush()
    else:
        user.last_login_at = datetime.now(timezone.utc)
        await db.flush()

    return TokenResponse(
        access_token=create_access_token(user.id, user.role),
        refresh_token=create_refresh_token(user.id),
    )

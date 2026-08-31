"""Dashboard analytics API routes."""

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.schemas import DashboardStats, EquityCurvePoint, RiskProfileResponse, RiskProfileUpdate
from app.models.user import Signal, Trade, User
from app.services.risk.manager import RiskManager

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats", response_model=DashboardStats)
async def dashboard_stats(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    pnl_result = await db.execute(
        select(func.coalesce(func.sum(Trade.pnl), 0)).where(
            Trade.user_id == user.id, Trade.status == "closed"
        )
    )
    total_pnl = float(pnl_result.scalar() or 0)

    closed = await db.execute(
        select(func.count()).select_from(Trade).where(
            Trade.user_id == user.id, Trade.status == "closed", Trade.pnl > 0
        )
    )
    total_closed = await db.execute(
        select(func.count()).select_from(Trade).where(
            Trade.user_id == user.id, Trade.status == "closed"
        )
    )
    wins = closed.scalar() or 0
    total = total_closed.scalar() or 0
    win_rate = wins / total if total > 0 else 0

    open_trades = await db.execute(
        select(func.count()).select_from(Trade).where(
            Trade.user_id == user.id, Trade.status == "open"
        )
    )

    from datetime import datetime, timezone
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0)
    signals_today = await db.execute(
        select(func.count()).select_from(Signal).where(
            Signal.user_id == user.id, Signal.created_at >= today
        )
    )

    risk_mgr = RiskManager(db)
    daily_pnl = await risk_mgr._daily_pnl(user.id)

    return DashboardStats(
        total_pnl=round(total_pnl, 2),
        win_rate=round(win_rate, 4),
        open_trades=open_trades.scalar() or 0,
        signals_today=signals_today.scalar() or 0,
        daily_drawdown_pct=round(abs(min(daily_pnl, 0)) / 10000 * 100, 2),
        portfolio_equity=round(10000 + total_pnl, 2),
    )


@router.get("/equity-curve", response_model=list[EquityCurvePoint])
async def equity_curve(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    initial_balance = 10000.0
    result = await db.execute(
        select(Trade)
        .where(Trade.user_id == user.id, Trade.status == "closed")
        .order_by(Trade.closed_at.asc())
    )
    closed_trades = result.scalars().all()

    points: list[EquityCurvePoint] = [
        EquityCurvePoint(day="Start", equity=initial_balance),
    ]
    balance = initial_balance
    for trade in closed_trades:
        balance += float(trade.pnl or 0)
        label = trade.closed_at.strftime("%b %d") if trade.closed_at else "Closed"
        points.append(EquityCurvePoint(day=label, equity=round(balance, 2)))

    if len(points) == 1:
        points.append(EquityCurvePoint(day="Today", equity=initial_balance))

    return points


@router.get("/risk", response_model=RiskProfileResponse)
async def get_risk_profile(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    mgr = RiskManager(db)
    profile = await mgr.get_or_create_profile(user.id)
    open_count = await mgr._count_open_trades(user.id)
    daily_pnl = await mgr._daily_pnl(user.id)
    balance = 10000.0
    return RiskProfileResponse(
        max_daily_drawdown_pct=float(profile.max_daily_drawdown_pct),
        max_risk_per_trade_pct=float(profile.max_risk_per_trade_pct),
        max_open_trades=profile.max_open_trades,
        max_spread_pips=float(profile.max_spread_pips),
        emergency_shutdown=profile.emergency_shutdown,
        open_trades=open_count,
        daily_pnl=round(daily_pnl, 2),
        daily_drawdown_pct=round(abs(min(daily_pnl, 0)) / balance * 100, 2),
        account_balance=balance,
    )


@router.patch("/risk", response_model=RiskProfileResponse)
async def update_risk_profile(
    data: RiskProfileUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    mgr = RiskManager(db)
    profile = await mgr.get_or_create_profile(user.id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(profile, field, value)
    await db.flush()
    return RiskProfileResponse(
        max_daily_drawdown_pct=float(profile.max_daily_drawdown_pct),
        max_risk_per_trade_pct=float(profile.max_risk_per_trade_pct),
        max_open_trades=profile.max_open_trades,
        max_spread_pips=float(profile.max_spread_pips),
        emergency_shutdown=profile.emergency_shutdown,
        open_trades=await mgr._count_open_trades(user.id),
        daily_pnl=round(await mgr._daily_pnl(user.id), 2),
        daily_drawdown_pct=round(abs(min(await mgr._daily_pnl(user.id), 0)) / 10000 * 100, 2),
        account_balance=10000,
    )

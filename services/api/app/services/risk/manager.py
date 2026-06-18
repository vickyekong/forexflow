"""Risk management engine — position sizing, drawdown limits, safety rules."""

from dataclasses import dataclass
from decimal import Decimal
from typing import Optional
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import RiskProfile, Trade


@dataclass
class RiskCheckResult:
    allowed: bool
    reason: Optional[str] = None
    suggested_lot_size: Optional[float] = None


class RiskManager:
    """Enforces per-user risk rules before trade execution."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_or_create_profile(self, user_id: UUID) -> RiskProfile:
        result = await self.db.execute(select(RiskProfile).where(RiskProfile.user_id == user_id))
        profile = result.scalar_one_or_none()
        if not profile:
            profile = RiskProfile(user_id=user_id)
            self.db.add(profile)
            await self.db.flush()
        return profile

    async def validate_trade(
        self,
        user_id: UUID,
        entry_price: float,
        stop_loss: float,
        account_balance: float,
        spread_pips: float,
        lot_size: Optional[float] = None,
        asset_class: str = "forex",
    ) -> RiskCheckResult:
        profile = await self.get_or_create_profile(user_id)

        if profile.emergency_shutdown:
            return RiskCheckResult(False, "Emergency shutdown is active")

        open_count = await self._count_open_trades(user_id)
        if open_count >= profile.max_open_trades:
            return RiskCheckResult(False, f"Max open trades ({profile.max_open_trades}) reached")

        spread_limit = float(profile.max_spread_pips)
        if asset_class == "stock":
            spread_limit = max(spread_limit, 0.50)
        if spread_pips > spread_limit:
            return RiskCheckResult(False, f"Spread {spread_pips:.2f} exceeds limit")

        daily_pnl = await self._daily_pnl(user_id)
        max_loss = account_balance * float(profile.max_daily_drawdown_pct) / 100
        if daily_pnl < -max_loss:
            return RiskCheckResult(False, f"Daily drawdown limit ({profile.max_daily_drawdown_pct}%) reached")

        risk_amount = account_balance * float(profile.max_risk_per_trade_pct) / 100
        price_risk = abs(entry_price - stop_loss)
        if price_risk == 0:
            return RiskCheckResult(False, "Invalid stop loss — zero price risk")

        if asset_class == "stock":
            suggested_qty = risk_amount / price_risk
            suggested_qty = round(max(1, min(suggested_qty, 1000)), 0)
            max_qty = suggested_qty * 1.5
            if lot_size and lot_size > max_qty:
                return RiskCheckResult(False, f"Share quantity exceeds risk limit. Max suggested: {int(suggested_qty)}")
            final_qty = lot_size or suggested_qty
            return RiskCheckResult(True, suggested_lot_size=final_qty)

        suggested_lot = risk_amount / (price_risk * 100000)
        suggested_lot = round(max(0.01, min(suggested_lot, 10.0)), 2)
        if lot_size and lot_size > suggested_lot * 1.5:
            return RiskCheckResult(False, f"Lot size exceeds risk limit. Max suggested: {suggested_lot}")
        final_lot = lot_size or suggested_lot
        return RiskCheckResult(True, suggested_lot_size=final_lot)

    async def _count_open_trades(self, user_id: UUID) -> int:
        result = await self.db.execute(
            select(func.count()).select_from(Trade).where(
                Trade.user_id == user_id, Trade.status == "open"
            )
        )
        return result.scalar() or 0

    async def _daily_pnl(self, user_id: UUID) -> float:
        from datetime import datetime, timezone
        today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
        result = await self.db.execute(
            select(func.coalesce(func.sum(Trade.pnl), 0)).where(
                Trade.user_id == user_id,
                Trade.closed_at >= today,
            )
        )
        return float(result.scalar() or 0)

    def calculate_trailing_stop(
        self, direction: str, current_price: float, entry_price: float,
        trailing_distance: float, asset_class: str = "forex",
    ) -> Optional[float]:
        if direction == "BUY":
            new_sl = current_price - trailing_distance
            return new_sl if new_sl > entry_price else None
        if direction == "SELL":
            new_sl = current_price + trailing_distance
            return new_sl if new_sl < entry_price else None
        return None

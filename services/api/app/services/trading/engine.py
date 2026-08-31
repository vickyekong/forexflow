"""Automated trade execution engine for forex and stocks."""

from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import CurrencyPair, Signal, Trade, User
from app.services.instruments.resolver import InstrumentResolver
from app.services.risk.manager import RiskManager


class TradingEngine:
    """Executes trades in paper/demo/live modes with smart order management."""

    DEFAULT_BALANCE = 10000.0

    def __init__(self, db: AsyncSession):
        self.db = db
        self.risk_manager = RiskManager(db)
        self.instruments = InstrumentResolver(db)

    async def execute_from_signal(
        self,
        user: User,
        signal_id: UUID,
        mode: str = "paper",
        lot_size: float | None = None,
    ) -> Trade:
        signal = await self._get_signal(signal_id, user.id)
        if signal.direction not in ("BUY", "SELL"):
            raise ValueError("Only BUY or SELL signals can be executed")
        if signal.entry_price is None or signal.stop_loss is None:
            raise ValueError("Signal is missing entry price or stop loss")
        asset_class = signal.asset_class or "forex"

        spread = 0.02 if asset_class == "stock" else 1.5
        risk_check = await self.risk_manager.validate_trade(
            user_id=user.id,
            entry_price=float(signal.entry_price),
            stop_loss=float(signal.stop_loss),
            account_balance=self.DEFAULT_BALANCE,
            spread_pips=spread,
            lot_size=lot_size,
            asset_class=asset_class,
        )

        default_size = 1 if asset_class == "stock" else 0.01
        trade_kwargs = {
            "user_id": user.id,
            "asset_class": asset_class,
            "pair_id": signal.pair_id,
            "stock_id": signal.stock_id,
            "signal_id": signal.id,
            "direction": signal.direction,
            "mode": mode,
            "lot_size": Decimal(str(lot_size or default_size)),
        }

        if not risk_check.allowed:
            raise ValueError(risk_check.reason or "Trade blocked by risk controls")

        final_size = risk_check.suggested_lot_size or default_size
        trade = Trade(
            status="open",
            entry_price=signal.entry_price,
            stop_loss=signal.stop_loss,
            take_profit=signal.take_profit,
            lot_size=Decimal(str(final_size)),
            opened_at=datetime.now(timezone.utc),
            **{k: v for k, v in trade_kwargs.items() if k != "lot_size"},
        )
        self.db.add(trade)
        await self.db.flush()
        return trade

    async def close_trade(self, trade_id: UUID, exit_price: float, reason: str = "manual", user_id: UUID | None = None) -> Trade:
        query = select(Trade).where(Trade.id == trade_id)
        if user_id is not None:
            query = query.where(Trade.user_id == user_id)
        result = await self.db.execute(query)
        trade = result.scalar_one_or_none()
        if not trade:
            raise ValueError("Trade not found")
        trade.exit_price = Decimal(str(exit_price))
        trade.status = "closed"
        trade.closed_at = datetime.now(timezone.utc)

        asset_class = trade.asset_class or "forex"
        qty = float(trade.lot_size)
        entry = float(trade.entry_price)

        if asset_class == "stock":
            if trade.direction == "BUY":
                pnl = (exit_price - entry) * qty
            else:
                pnl = (entry - exit_price) * qty
            trade.pnl_pips = Decimal(str(round(exit_price - entry, 2)))
        else:
            pip_size = 0.0001
            if trade.pair_id:
                pair_row = await self.db.execute(select(CurrencyPair).where(CurrencyPair.id == trade.pair_id))
                pair = pair_row.scalar_one_or_none()
                if pair and pair.pip_size:
                    pip_size = float(pair.pip_size)
            if trade.direction == "BUY":
                pips = (exit_price - entry) / pip_size
            else:
                pips = (entry - exit_price) / pip_size
            trade.pnl_pips = Decimal(str(round(pips, 1)))
            pnl = pips * qty * 10

        trade.pnl = Decimal(str(round(pnl, 2)))
        await self.db.flush()
        return trade

    async def partial_close(self, trade_id: UUID, pct: float, exit_price: float) -> dict:
        result = await self.db.execute(select(Trade).where(Trade.id == trade_id))
        trade = result.scalar_one()
        close_qty = float(trade.lot_size) * (pct / 100)
        remaining = float(trade.lot_size) - close_qty
        trade.lot_size = Decimal(str(round(remaining, 2 if trade.asset_class == "stock" else 4)))
        partial_pnl = float(trade.pnl or 0) * (pct / 100)
        return {"closed_qty": close_qty, "remaining_qty": remaining, "partial_pnl": partial_pnl}

    async def _get_signal(self, signal_id: UUID, user_id: UUID) -> Signal:
        result = await self.db.execute(select(Signal).where(Signal.id == signal_id, Signal.user_id == user_id))
        signal = result.scalar_one_or_none()
        if not signal:
            raise ValueError("Signal not found")
        return signal

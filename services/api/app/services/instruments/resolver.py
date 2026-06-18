"""Resolve trading instruments across forex pairs and stocks."""

from dataclasses import dataclass
from typing import Literal, Optional
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import CurrencyPair, StockSymbol

AssetClass = Literal["forex", "stock"]


@dataclass
class Instrument:
    id: UUID
    symbol: str
    asset_class: AssetClass
    tick_size: float
    min_quantity: float
    display_name: Optional[str] = None


class InstrumentResolver:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def resolve(self, symbol: str, asset_class: AssetClass = "forex") -> Instrument:
        normalized = symbol.upper().strip()
        if asset_class == "stock":
            return await self._resolve_stock(normalized)
        return await self._resolve_forex(normalized)

    async def _resolve_forex(self, symbol: str) -> Instrument:
        fx_symbol = symbol if "/" in symbol else f"{symbol[:3]}/{symbol[3:]}" if len(symbol) == 6 else symbol
        result = await self.db.execute(select(CurrencyPair).where(CurrencyPair.symbol == fx_symbol))
        pair = result.scalar_one_or_none()
        if not pair:
            raise ValueError(f"Forex pair {fx_symbol} not found")
        return Instrument(
            id=pair.id,
            symbol=pair.symbol,
            asset_class="forex",
            tick_size=float(pair.pip_size),
            min_quantity=float(pair.min_lot),
        )

    async def _resolve_stock(self, symbol: str) -> Instrument:
        result = await self.db.execute(select(StockSymbol).where(StockSymbol.symbol == symbol))
        stock = result.scalar_one_or_none()
        if not stock:
            raise ValueError(f"Stock {symbol} not found")
        return Instrument(
            id=stock.id,
            symbol=stock.symbol,
            asset_class="stock",
            tick_size=float(stock.tick_size),
            min_quantity=float(stock.min_quantity),
            display_name=stock.name,
        )

    async def symbol_for_signal(self, signal) -> str:
        if signal.asset_class == "stock" and signal.stock_id:
            result = await self.db.execute(select(StockSymbol).where(StockSymbol.id == signal.stock_id))
            stock = result.scalar_one_or_none()
            return stock.symbol if stock else "UNKNOWN"
        if signal.pair_id:
            result = await self.db.execute(select(CurrencyPair).where(CurrencyPair.id == signal.pair_id))
            pair = result.scalar_one_or_none()
            return pair.symbol if pair else "UNKNOWN"
        return "UNKNOWN"

    async def symbol_for_trade(self, trade) -> str:
        if trade.asset_class == "stock" and trade.stock_id:
            result = await self.db.execute(select(StockSymbol).where(StockSymbol.id == trade.stock_id))
            stock = result.scalar_one_or_none()
            return stock.symbol if stock else "UNKNOWN"
        if trade.pair_id:
            result = await self.db.execute(select(CurrencyPair).where(CurrencyPair.id == trade.pair_id))
            pair = result.scalar_one_or_none()
            return pair.symbol if pair else "UNKNOWN"
        return "UNKNOWN"

"""Trading execution API routes for forex and stocks."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.schemas import TradeExecuteRequest, TradeResponse
from app.models.user import Trade, User
from app.services.instruments.resolver import InstrumentResolver
from app.services.notifications.service import NotificationService
from app.services.trading.engine import TradingEngine

router = APIRouter(prefix="/trades", tags=["Trades"])


@router.post("/execute", response_model=TradeResponse)
async def execute_trade(
    data: TradeExecuteRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    engine = TradingEngine(db)
    try:
        trade = await engine.execute_from_signal(user, data.signal_id, data.mode, data.lot_size)
    except ValueError as e:
        detail = str(e)
        code = 404 if detail == "Signal not found" else 409
        raise HTTPException(status_code=code, detail=detail)
    resolver = InstrumentResolver(db)
    symbol = await resolver.symbol_for_trade(trade)

    if trade.status == "open":
        notifier = NotificationService(db)
        await notifier.send_trade_alert(
            user.id,
            user.email,
            {
                "symbol": symbol,
                "asset_class": trade.asset_class or "forex",
                "direction": trade.direction,
                "mode": trade.mode,
                "status": trade.status,
                "entry_price": float(trade.entry_price) if trade.entry_price else None,
                "lot_size": float(trade.lot_size),
            },
        )

    return TradeResponse(
        id=trade.id,
        symbol=symbol,
        asset_class=trade.asset_class or "forex",
        direction=trade.direction,
        mode=trade.mode,
        status=trade.status,
        entry_price=float(trade.entry_price) if trade.entry_price else None,
        stop_loss=float(trade.stop_loss) if trade.stop_loss else None,
        take_profit=float(trade.take_profit) if trade.take_profit else None,
        lot_size=float(trade.lot_size),
        pnl=float(trade.pnl) if trade.pnl is not None else None,
        opened_at=trade.opened_at,
    )


@router.get("/", response_model=list[TradeResponse])
async def list_trades(
    status_filter: str | None = None,
    asset_class: str | None = None,
    limit: int = 50,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    query = (
        select(Trade)
        .where(Trade.user_id == user.id)
        .order_by(Trade.created_at.desc())
        .limit(limit)
    )
    if status_filter:
        query = query.where(Trade.status == status_filter)
    if asset_class in ("forex", "stock"):
        query = query.where(Trade.asset_class == asset_class)

    result = await db.execute(query)
    resolver = InstrumentResolver(db)
    trades = result.scalars().all()

    responses = []
    for t in trades:
        symbol = await resolver.symbol_for_trade(t)
        responses.append(TradeResponse(
            id=t.id,
            symbol=symbol,
            asset_class=t.asset_class or "forex",
            direction=t.direction,
            mode=t.mode,
            status=t.status,
            entry_price=float(t.entry_price) if t.entry_price else None,
            stop_loss=float(t.stop_loss) if t.stop_loss else None,
            take_profit=float(t.take_profit) if t.take_profit else None,
            lot_size=float(t.lot_size),
            pnl=float(t.pnl) if t.pnl is not None else None,
            opened_at=t.opened_at,
        ))
    return responses


@router.post("/{trade_id}/close", response_model=TradeResponse)
async def close_trade(
    trade_id: UUID,
    exit_price: float | None = None,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Trade).where(Trade.id == trade_id, Trade.user_id == user.id)
    )
    trade_row = result.scalar_one_or_none()
    if not trade_row:
        raise HTTPException(status_code=404, detail="Trade not found")
    if trade_row.status != "open":
        raise HTTPException(status_code=409, detail="Trade is not open")

    resolver = InstrumentResolver(db)
    symbol = await resolver.symbol_for_trade(trade_row)
    price = exit_price
    if price is None:
        from app.services.market_data.engine import get_market_engine
        tick = await get_market_engine(trade_row.asset_class or "forex").get_tick(symbol)
        price = float(tick.get("bid") or tick.get("ask") or trade_row.entry_price or 0)

    engine = TradingEngine(db)
    try:
        trade = await engine.close_trade(trade_id, price, user_id=user.id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    symbol = await resolver.symbol_for_trade(trade)

    from app.models.user import JournalEntry
    db.add(
        JournalEntry(
            user_id=user.id,
            trade_id=trade.id,
            title=f"Closed {symbol} {trade.direction}",
            content=f"Paper close at {price}. PnL {float(trade.pnl or 0):.2f}.",
            mood="neutral",
            tags=["auto", trade.mode],
        )
    )
    await db.flush()

    return TradeResponse(
        id=trade.id,
        symbol=symbol,
        asset_class=trade.asset_class or "forex",
        direction=trade.direction,
        mode=trade.mode,
        status=trade.status,
        entry_price=float(trade.entry_price) if trade.entry_price else None,
        stop_loss=float(trade.stop_loss) if trade.stop_loss else None,
        take_profit=float(trade.take_profit) if trade.take_profit else None,
        lot_size=float(trade.lot_size),
        pnl=float(trade.pnl) if trade.pnl is not None else None,
        opened_at=trade.opened_at,
    )

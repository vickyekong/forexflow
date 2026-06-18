"""Backtesting API routes for forex and stocks."""

from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.schemas import BacktestRequest, BacktestResponse
from app.models.user import BacktestRun, User
from app.services.backtest.engine import BacktestEngine
from app.services.instruments.resolver import InstrumentResolver
from app.services.market_data.engine import get_market_engine

router = APIRouter(prefix="/backtest", tags=["Backtesting"])


@router.post("/run", response_model=BacktestResponse)
async def run_backtest(
    data: BacktestRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    asset_class = data.asset_class if data.asset_class in ("forex", "stock") else "forex"
    resolver = InstrumentResolver(db)
    try:
        instrument = await resolver.resolve(data.symbol, asset_class)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

    market = get_market_engine(asset_class)
    df = await market.get_candles(instrument.symbol, data.timeframe, count=1000)

    engine = BacktestEngine(initial_balance=data.initial_balance)
    result = engine.run(df, asset_class=asset_class)

    run = BacktestRun(
        user_id=user.id,
        asset_class=asset_class,
        pair_id=instrument.id if asset_class == "forex" else None,
        stock_id=instrument.id if asset_class == "stock" else None,
        timeframe=data.timeframe,
        start_date=data.start_date,
        end_date=data.end_date,
        initial_balance=Decimal(str(data.initial_balance)),
        final_balance=Decimal(str(result.final_balance)),
        win_rate=Decimal(str(result.win_rate)),
        profit_factor=Decimal(str(result.profit_factor)),
        sharpe_ratio=Decimal(str(result.sharpe_ratio)),
        max_drawdown_pct=Decimal(str(result.max_drawdown_pct)),
        equity_curve=result.equity_curve,
        status="completed",
    )
    db.add(run)
    await db.flush()

    return BacktestResponse(
        id=run.id,
        symbol=instrument.symbol,
        asset_class=asset_class,
        win_rate=result.win_rate,
        profit_factor=result.profit_factor,
        sharpe_ratio=result.sharpe_ratio,
        max_drawdown_pct=result.max_drawdown_pct,
        final_balance=result.final_balance,
        equity_curve=result.equity_curve,
        status="completed",
    )

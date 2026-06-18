"""Market data API routes for forex and stocks."""

from fastapi import APIRouter, Depends, Request

from app.core.rate_limit import limiter
from app.core.security import get_current_user
from app.models.schemas import CandleResponse, MarketOverview
from app.models.user import User
from app.services.market_data.engine import MarketDataEngine, get_market_engine
from app.services.market_data.stocks import StockMarketDataEngine

router = APIRouter(prefix="/market", tags=["Market Data"])

DEFAULT_PAIRS = ["EUR/USD", "GBP/USD", "USD/JPY", "AUD/USD", "USD/CAD", "USD/CHF"]
DEFAULT_STOCKS = ["AAPL", "MSFT", "GOOGL", "NVDA", "TSLA", "SPY"]


def _to_overview(d: dict, asset_class: str) -> MarketOverview:
    return MarketOverview(
        symbol=d["symbol"],
        asset_class=asset_class,
        bid=d["bid"],
        ask=d["ask"],
        spread=d["spread"],
        change_pct=d["change_pct"],
        trend=d["trend"],
        volume=d.get("volume"),
    )


# ─── Public live data (no auth required) ────────────────────────

public_router = APIRouter(prefix="/market/public", tags=["Market Data (Public)"])


@public_router.get("/forex", response_model=list[MarketOverview])
@limiter.limit("60/minute")
async def public_forex_overview(request: Request):
    engine = MarketDataEngine()
    data = await engine.get_multi_pair_overview(DEFAULT_PAIRS)
    return [_to_overview(d, "forex") for d in data]


@public_router.get("/stocks", response_model=list[MarketOverview])
@limiter.limit("60/minute")
async def public_stocks_overview(request: Request):
    engine = StockMarketDataEngine()
    data = await engine.get_overview(DEFAULT_STOCKS)
    return [_to_overview(d, "stock") for d in data]


@public_router.get("/combined", response_model=list[MarketOverview])
@limiter.limit("60/minute")
async def public_combined_overview(request: Request):
    forex_engine = MarketDataEngine()
    stock_engine = StockMarketDataEngine()
    forex_data = await forex_engine.get_multi_pair_overview(DEFAULT_PAIRS[:4])
    stock_data = await stock_engine.get_overview(DEFAULT_STOCKS[:4])
    return [_to_overview(d, "forex") for d in forex_data] + [_to_overview(d, "stock") for d in stock_data]


# ─── Authenticated routes ───────────────────────────────────────

@router.get("/overview", response_model=list[MarketOverview])
async def forex_overview(user: User = Depends(get_current_user)):
    engine = MarketDataEngine()
    data = await engine.get_multi_pair_overview(DEFAULT_PAIRS)
    return [_to_overview(d, "forex") for d in data]


@router.get("/stocks/overview", response_model=list[MarketOverview])
async def stocks_overview(user: User = Depends(get_current_user)):
    engine = StockMarketDataEngine()
    data = await engine.get_overview(DEFAULT_STOCKS)
    return [_to_overview(d, "stock") for d in data]


@router.get("/combined/overview", response_model=list[MarketOverview])
async def combined_overview(user: User = Depends(get_current_user)):
    forex_engine = MarketDataEngine()
    stock_engine = StockMarketDataEngine()
    forex_data = await forex_engine.get_multi_pair_overview(DEFAULT_PAIRS[:4])
    stock_data = await stock_engine.get_overview(DEFAULT_STOCKS[:4])
    return [_to_overview(d, "forex") for d in forex_data] + [_to_overview(d, "stock") for d in stock_data]


@router.get("/candles/{symbol}", response_model=list[CandleResponse])
async def get_candles(
    symbol: str,
    timeframe: str = "1h",
    count: int = 200,
    asset_class: str = "forex",
    user: User = Depends(get_current_user),
):
    engine = get_market_engine(asset_class)
    normalized = symbol.replace("-", "/") if asset_class == "forex" else symbol.upper()
    df = await engine.get_candles(normalized, timeframe, count)
    return [
        CandleResponse(
            time=row["time"].to_pydatetime() if hasattr(row["time"], "to_pydatetime") else row["time"],
            open=float(row["open"]),
            high=float(row["high"]),
            low=float(row["low"]),
            close=float(row["close"]),
            volume=float(row["volume"]),
        )
        for _, row in df.iterrows()
    ]


@router.get("/tick/{symbol}")
async def get_tick(symbol: str, asset_class: str = "forex", user: User = Depends(get_current_user)):
    engine = get_market_engine(asset_class)
    normalized = symbol.replace("-", "/") if asset_class == "forex" else symbol.upper()
    return await engine.get_tick(normalized)

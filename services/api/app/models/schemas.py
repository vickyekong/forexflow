"""Pydantic request/response schemas."""

from datetime import datetime
from decimal import Decimal
from typing import Any, Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


# ─── Auth ───────────────────────────────────────────────────────

class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    id: UUID
    email: str
    full_name: Optional[str]
    role: str
    onboarding_completed: bool
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── Signals ────────────────────────────────────────────────────

class SignalGenerateRequest(BaseModel):
    symbol: str
    asset_class: str = "forex"  # forex | stock
    timeframe: str = "1h"
    strategy_id: Optional[UUID] = None


class SignalResponse(BaseModel):
    id: UUID
    symbol: str
    asset_class: str = "forex"
    direction: str
    confidence: float
    entry_price: Optional[float]
    stop_loss: Optional[float]
    take_profit: Optional[float]
    timeframe: str
    rationale: Optional[str]
    indicators: Optional[dict[str, Any]]
    created_at: datetime


# ─── Trades ─────────────────────────────────────────────────────

class TradeExecuteRequest(BaseModel):
    signal_id: UUID
    mode: str = "paper"
    lot_size: Optional[float] = None


class TradeResponse(BaseModel):
    id: UUID
    symbol: str
    asset_class: str = "forex"
    direction: str
    mode: str
    status: str
    entry_price: Optional[float]
    stop_loss: Optional[float]
    take_profit: Optional[float]
    lot_size: float
    pnl: Optional[float]
    opened_at: Optional[datetime]


# ─── Backtesting ────────────────────────────────────────────────

class BacktestRequest(BaseModel):
    symbol: str
    asset_class: str = "forex"
    timeframe: str = "1h"
    start_date: datetime
    end_date: datetime
    initial_balance: float = 10000
    strategy_config: Optional[dict[str, Any]] = None


class BacktestResponse(BaseModel):
    id: UUID
    symbol: str
    asset_class: str = "forex"
    win_rate: Optional[float]
    profit_factor: Optional[float]
    sharpe_ratio: Optional[float]
    max_drawdown_pct: Optional[float]
    final_balance: Optional[float]
    equity_curve: Optional[list]
    status: str


# ─── Risk ───────────────────────────────────────────────────────

class RiskProfileUpdate(BaseModel):
    max_daily_drawdown_pct: Optional[float] = None
    max_risk_per_trade_pct: Optional[float] = None
    max_open_trades: Optional[int] = None
    max_spread_pips: Optional[float] = None
    emergency_shutdown: Optional[bool] = None


class RiskProfileResponse(BaseModel):
    max_daily_drawdown_pct: float
    max_risk_per_trade_pct: float
    max_open_trades: int
    max_spread_pips: float
    emergency_shutdown: bool


# ─── Market Data ────────────────────────────────────────────────

class CandleResponse(BaseModel):
    time: datetime
    open: float
    high: float
    low: float
    close: float
    volume: float


class MarketOverview(BaseModel):
    symbol: str
    asset_class: str = "forex"
    bid: float
    ask: float
    spread: float
    change_pct: float
    trend: str
    volume: Optional[float] = None


# ─── Dashboard ──────────────────────────────────────────────────

class DashboardStats(BaseModel):
    total_pnl: float
    win_rate: float
    open_trades: int
    signals_today: int
    daily_drawdown_pct: float
    portfolio_equity: float


class EquityCurvePoint(BaseModel):
    day: str
    equity: float

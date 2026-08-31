"""Pydantic request/response schemas."""

from datetime import datetime
from decimal import Decimal
from typing import Any, Literal, Optional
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


class RefreshRequest(BaseModel):
    refresh_token: str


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
    asset_class: Literal["forex", "stock"] = "forex"
    timeframe: Literal["1m", "5m", "15m", "1h", "4h", "1d"] = "1h"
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
    mode: Literal["paper", "demo", "live"] = "paper"
    lot_size: Optional[float] = Field(default=None, gt=0)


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
    asset_class: Literal["forex", "stock"] = "forex"
    timeframe: Literal["1m", "5m", "15m", "1h", "4h", "1d"] = "1h"
    start_date: datetime
    end_date: datetime
    initial_balance: float = Field(default=10000, gt=0)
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
    max_daily_drawdown_pct: Optional[float] = Field(default=None, ge=0.1, le=50)
    max_risk_per_trade_pct: Optional[float] = Field(default=None, ge=0.1, le=10)
    max_open_trades: Optional[int] = Field(default=None, ge=1, le=50)
    max_spread_pips: Optional[float] = Field(default=None, ge=0.1, le=100)
    emergency_shutdown: Optional[bool] = None


class RiskProfileResponse(BaseModel):
    max_daily_drawdown_pct: float
    max_risk_per_trade_pct: float
    max_open_trades: int
    max_spread_pips: float
    emergency_shutdown: bool
    open_trades: int = 0
    daily_pnl: float = 0
    daily_drawdown_pct: float = 0
    account_balance: float = 10000


class OnboardingComplete(BaseModel):
    risk_pct: Optional[float] = 1.0
    max_open_trades: Optional[int] = 5


class SubscriptionResponse(BaseModel):
    tier: str
    status: str
    current_period_end: Optional[datetime] = None
    billing_configured: bool = False


class JournalCreate(BaseModel):
    title: str
    content: Optional[str] = None
    mood: Optional[str] = None
    trade_id: Optional[UUID] = None
    tags: list[str] = []


class JournalResponse(BaseModel):
    id: UUID
    title: Optional[str]
    content: Optional[str]
    mood: Optional[str]
    tags: list = []
    created_at: datetime

    model_config = {"from_attributes": True}


class CalendarEventResponse(BaseModel):
    id: UUID
    event_name: str
    currency: Optional[str]
    impact: Optional[str]
    forecast: Optional[str]
    previous: Optional[str]
    actual: Optional[str]
    event_time: datetime

    model_config = {"from_attributes": True}


class StrategyResponse(BaseModel):
    id: UUID
    name: str
    description: Optional[str] = None
    author: str = "Trigga FX"
    price: float
    rating: float
    subscribers: int
    win_rate: Optional[float] = None


class VaultKeyCreate(BaseModel):
    name: str
    permission: str = "signals:read"


class VaultKeyResponse(BaseModel):
    id: UUID
    name: str
    prefix: str
    permissions: list[str]
    status: str
    last_used_at: Optional[datetime]
    created_at: datetime
    plaintext: Optional[str] = None


class BrokerResponse(BaseModel):
    id: UUID
    provider: str
    label: Optional[str]
    account_mask: str
    status: str
    is_demo: bool
    last_sync_at: Optional[datetime]


class WebhookCreate(BaseModel):
    name: str
    url: str
    event: str = "signal.created"


class WebhookEndpointResponse(BaseModel):
    id: UUID
    name: str
    kind: str
    url: str
    events: list[str]
    status: str
    secret_prefix: str
    last_delivery_at: Optional[datetime]
    plaintext_secret: Optional[str] = None


class WebhookDeliveryResponse(BaseModel):
    id: UUID
    endpoint_id: UUID
    event: str
    status: str
    status_code: Optional[int]
    latency_ms: Optional[int]
    received_at: datetime
    payload_preview: Optional[str]

    model_config = {"from_attributes": True}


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

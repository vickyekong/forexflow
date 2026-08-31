"""TradingView webhook receiver and user webhook management."""

import hashlib
import hmac
import secrets
from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.rate_limit import limiter
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.schemas import WebhookCreate, WebhookDeliveryResponse, WebhookEndpointResponse
from app.models.user import User, WebhookDelivery, WebhookEndpoint

router = APIRouter(prefix="/webhooks", tags=["Webhooks"])
settings = get_settings()


class TradingViewAlert(BaseModel):
    symbol: str
    action: str
    price: float
    timeframe: str = "1h"
    message: str = ""


def _hash_secret(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


async def _ensure_inbound(db: AsyncSession, user: User) -> tuple[WebhookEndpoint, str | None]:
    result = await db.execute(
        select(WebhookEndpoint).where(
            WebhookEndpoint.user_id == user.id, WebhookEndpoint.kind == "inbound"
        )
    )
    existing = result.scalar_one_or_none()
    if existing:
        return existing, None
    plaintext = f"tvsec_{secrets.token_hex(12)}"
    endpoint = WebhookEndpoint(
        user_id=user.id,
        name="TradingView ingest",
        kind="inbound",
        url="/webhooks/tradingview",
        events=["alert.buy", "alert.sell"],
        status="active",
        secret_hash=_hash_secret(plaintext),
        secret_prefix=plaintext[:8],
    )
    db.add(endpoint)
    await db.flush()
    return endpoint, plaintext


def _to_endpoint(item: WebhookEndpoint, plaintext: str | None = None) -> WebhookEndpointResponse:
    return WebhookEndpointResponse(
        id=item.id,
        name=item.name,
        kind=item.kind,
        url=item.url,
        events=list(item.events or []),
        status=item.status,
        secret_prefix=item.secret_prefix,
        last_delivery_at=item.last_delivery_at,
        plaintext_secret=plaintext,
    )


@router.get("/endpoints", response_model=list[WebhookEndpointResponse])
async def list_endpoints(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    inbound, secret = await _ensure_inbound(db, user)
    result = await db.execute(
        select(WebhookEndpoint)
        .where(WebhookEndpoint.user_id == user.id)
        .order_by(WebhookEndpoint.created_at.desc())
    )
    items = result.scalars().all()
    return [_to_endpoint(item, secret if item.id == inbound.id else None) for item in items]


@router.post("/endpoints", response_model=WebhookEndpointResponse)
async def create_endpoint(
    data: WebhookCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not data.name.strip() or not data.url.strip():
        raise HTTPException(status_code=400, detail="Name and destination URL are required")
    plaintext = f"whsec_{secrets.token_hex(12)}"
    endpoint = WebhookEndpoint(
        user_id=user.id,
        name=data.name.strip(),
        kind="outbound",
        url=data.url.strip(),
        events=[data.event],
        status="active",
        secret_hash=_hash_secret(plaintext),
        secret_prefix=plaintext[:8],
    )
    db.add(endpoint)
    await db.flush()
    return _to_endpoint(endpoint, plaintext)


@router.post("/endpoints/{endpoint_id}/toggle", response_model=WebhookEndpointResponse)
async def toggle_endpoint(
    endpoint_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(WebhookEndpoint).where(
            WebhookEndpoint.id == endpoint_id, WebhookEndpoint.user_id == user.id
        )
    )
    endpoint = result.scalar_one_or_none()
    if not endpoint or endpoint.kind == "inbound":
        raise HTTPException(status_code=404, detail="Endpoint not found")
    endpoint.status = "active" if endpoint.status == "paused" else "paused"
    await db.flush()
    return _to_endpoint(endpoint)


@router.delete("/endpoints/{endpoint_id}")
async def delete_endpoint(
    endpoint_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(WebhookEndpoint).where(
            WebhookEndpoint.id == endpoint_id, WebhookEndpoint.user_id == user.id
        )
    )
    endpoint = result.scalar_one_or_none()
    if not endpoint or endpoint.kind == "inbound":
        raise HTTPException(status_code=404, detail="Endpoint not found")
    await db.delete(endpoint)
    await db.flush()
    return {"deleted": True}


@router.get("/deliveries", response_model=list[WebhookDeliveryResponse])
async def list_deliveries(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(WebhookEndpoint.id).where(WebhookEndpoint.user_id == user.id))
    ids = [row[0] for row in result.all()]
    if not ids:
        return []
    deliveries = await db.execute(
        select(WebhookDelivery)
        .where(WebhookDelivery.endpoint_id.in_(ids))
        .order_by(WebhookDelivery.received_at.desc())
        .limit(25)
    )
    return deliveries.scalars().all()


@router.post("/tradingview")
@limiter.limit("60/minute")
async def tradingview_webhook(
    request: Request,
    alert: TradingViewAlert,
    x_webhook_secret: str = Header(default=""),
    db: AsyncSession = Depends(get_db),
):
    secret_hash = _hash_secret(x_webhook_secret) if x_webhook_secret else ""
    result = await db.execute(
        select(WebhookEndpoint).where(
            WebhookEndpoint.kind == "inbound",
            WebhookEndpoint.secret_hash == secret_hash,
            WebhookEndpoint.status == "active",
        )
    )
    endpoint = result.scalar_one_or_none()
    user = None
    if endpoint:
        user_result = await db.execute(select(User).where(User.id == endpoint.user_id))
        user = user_result.scalar_one_or_none()
    elif settings.tradingview_webhook_secret and hmac.compare_digest(
        hashlib.sha256(x_webhook_secret.encode("utf-8")).digest(),
        hashlib.sha256(settings.tradingview_webhook_secret.encode("utf-8")).digest(),
    ):
        user_result = await db.execute(select(User).where(User.email == "demo@forexflow.io"))
        user = user_result.scalar_one_or_none()
    else:
        raise HTTPException(status_code=401, detail="Invalid webhook secret")

    if not user:
        raise HTTPException(status_code=401, detail="No account bound to this webhook")

    from app.models.user import Signal
    from app.services.ai.signal_engine import SignalEngine
    from app.services.instruments.resolver import InstrumentResolver
    from app.services.market_data.engine import get_market_engine
    from app.services.trading.engine import TradingEngine

    symbol = alert.symbol.replace("EURUSD", "EUR/USD").replace("GBPUSD", "GBP/USD")
    if "/" not in symbol and len(symbol) == 6:
        symbol = f"{symbol[:3]}/{symbol[3:]}"
    asset_class = "forex" if "/" in symbol else "stock"
    resolver = InstrumentResolver(db)
    try:
        instrument = await resolver.resolve(symbol, asset_class)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

    market = get_market_engine(asset_class)
    df = await market.get_candles(instrument.symbol, alert.timeframe, count=250)
    engine = SignalEngine()
    generated = engine.generate(df, {"direction": alert.action.upper(), "confidence": 0.7}, asset_class=asset_class)
    direction = "BUY" if alert.action.lower() == "buy" else "SELL" if alert.action.lower() == "sell" else generated.direction

    signal = Signal(
        user_id=user.id,
        asset_class=asset_class,
        pair_id=instrument.id if asset_class == "forex" else None,
        stock_id=instrument.id if asset_class == "stock" else None,
        direction=direction if direction in ("BUY", "SELL", "HOLD") else generated.direction,
        confidence=generated.confidence,
        entry_price=alert.price or generated.entry_price,
        stop_loss=generated.stop_loss,
        take_profit=generated.take_profit,
        timeframe=alert.timeframe,
        rationale=alert.message or generated.rationale or "TradingView alert",
        indicators_snapshot=generated.indicators,
    )
    db.add(signal)
    await db.flush()

    trade_id = None
    trade_status = None
    if signal.direction in ("BUY", "SELL"):
        try:
            trade = await TradingEngine(db).execute_from_signal(user, signal.id, "paper", None)
            trade_id = str(trade.id)
            trade_status = trade.status
        except ValueError:
            trade_status = "rejected"

    if endpoint:
        endpoint.last_delivery_at = datetime.now(timezone.utc)
        db.add(
            WebhookDelivery(
                endpoint_id=endpoint.id,
                event=f"alert.{alert.action.lower()}",
                status="delivered",
                status_code=202,
                latency_ms=12,
                payload_preview=f'{{ "symbol": "{symbol}", "action": "{alert.action}", "price": {alert.price} }}',
            )
        )
        await db.flush()

    return {
        "received": True,
        "symbol": symbol,
        "action": alert.action,
        "price": alert.price,
        "signal_id": str(signal.id),
        "trade_id": trade_id,
        "trade_status": trade_status,
        "message": alert.message,
    }

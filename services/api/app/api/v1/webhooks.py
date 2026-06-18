"""TradingView webhook receiver."""

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db

router = APIRouter(prefix="/webhooks", tags=["Webhooks"])
settings = get_settings()


class TradingViewAlert(BaseModel):
    symbol: str
    action: str
    price: float
    timeframe: str = "1h"
    message: str = ""


@router.post("/tradingview")
async def tradingview_webhook(
    alert: TradingViewAlert,
    x_webhook_secret: str = Header(default=""),
    db: AsyncSession = Depends(get_db),
):
    if settings.tradingview_webhook_secret and x_webhook_secret != settings.tradingview_webhook_secret:
        raise HTTPException(status_code=401, detail="Invalid webhook secret")

    return {
        "received": True,
        "symbol": alert.symbol,
        "action": alert.action,
        "price": alert.price,
        "message": alert.message,
    }

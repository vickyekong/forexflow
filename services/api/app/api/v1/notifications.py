"""Notification API routes."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.services.notifications.service import NotificationService

router = APIRouter(prefix="/notifications", tags=["Notifications"])


class NotificationResponse(BaseModel):
    id: UUID
    channel: str
    title: str
    body: str | None
    payload: dict | None
    is_read: bool
    sent_at: str


class NotificationPreferencesResponse(BaseModel):
    channels: list[str]
    telegram_chat_id: str | None
    email_enabled: bool
    signal_alerts: bool
    trade_alerts: bool
    risk_alerts: bool
    market_commentary: bool


class NotificationPreferencesUpdate(BaseModel):
    channels: list[str] | None = None
    telegram_chat_id: str | None = None
    email_enabled: bool | None = None
    signal_alerts: bool | None = None
    trade_alerts: bool | None = None
    risk_alerts: bool | None = None
    market_commentary: bool | None = None


@router.get("/", response_model=list[NotificationResponse])
async def list_notifications(
    limit: int = 30,
    unread_only: bool = False,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = NotificationService(db)
    items = await service.list_notifications(user.id, limit, unread_only)
    return [
        NotificationResponse(
            id=n.id,
            channel=n.channel,
            title=n.title,
            body=n.body,
            payload=n.payload,
            is_read=n.is_read,
            sent_at=n.sent_at.isoformat(),
        )
        for n in items
    ]


@router.get("/unread-count")
async def unread_count(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    service = NotificationService(db)
    return {"count": await service.unread_count(user.id)}


@router.post("/{notification_id}/read")
async def mark_read(
    notification_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = NotificationService(db)
    if not await service.mark_read(user.id, notification_id):
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"status": "ok"}


@router.post("/read-all")
async def mark_all_read(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    service = NotificationService(db)
    count = await service.mark_all_read(user.id)
    return {"marked": count}


@router.get("/preferences", response_model=NotificationPreferencesResponse)
async def get_preferences(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    service = NotificationService(db)
    prefs = await service.get_or_create_preferences(user.id)
    return NotificationPreferencesResponse(
        channels=prefs.channels or ["web"],
        telegram_chat_id=prefs.telegram_chat_id,
        email_enabled=prefs.email_enabled,
        signal_alerts=prefs.signal_alerts,
        trade_alerts=prefs.trade_alerts,
        risk_alerts=prefs.risk_alerts,
        market_commentary=prefs.market_commentary,
    )


@router.patch("/preferences", response_model=NotificationPreferencesResponse)
async def update_preferences(
    data: NotificationPreferencesUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = NotificationService(db)
    prefs = await service.get_or_create_preferences(user.id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(prefs, field, value)
    await db.flush()
    return NotificationPreferencesResponse(
        channels=prefs.channels or ["web"],
        telegram_chat_id=prefs.telegram_chat_id,
        email_enabled=prefs.email_enabled,
        signal_alerts=prefs.signal_alerts,
        trade_alerts=prefs.trade_alerts,
        risk_alerts=prefs.risk_alerts,
        market_commentary=prefs.market_commentary,
    )


@router.post("/test")
async def send_test_notification(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    service = NotificationService(db)
    result = await service.send_signal_alert(
        user.id,
        user.email,
        {
            "symbol": "EUR/USD",
            "asset_class": "forex",
            "direction": "BUY",
            "confidence": 0.75,
            "entry_price": 1.0850,
            "stop_loss": 1.0820,
            "take_profit": 1.0900,
            "timeframe": "1h",
            "rationale": "Test notification from Trigga FX settings.",
        },
    )
    return result

"""Multi-channel notification delivery with DB persistence and Redis pub/sub."""

import json
import logging
from typing import Optional
from uuid import UUID

import httpx
import redis.asyncio as aioredis
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models.user import Notification, NotificationPreference

logger = logging.getLogger(__name__)
settings = get_settings()


class NotificationService:
    """Dispatches alerts via web, Telegram, and email."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_or_create_preferences(self, user_id: UUID) -> NotificationPreference:
        result = await self.db.execute(
            select(NotificationPreference).where(NotificationPreference.user_id == user_id)
        )
        prefs = result.scalar_one_or_none()
        if not prefs:
            prefs = NotificationPreference(user_id=user_id, channels=["web", "email"])
            self.db.add(prefs)
            await self.db.flush()
        return prefs

    async def send_signal_alert(
        self,
        user_id: UUID,
        user_email: str,
        signal: dict,
    ) -> dict:
        prefs = await self.get_or_create_preferences(user_id)
        if not prefs.signal_alerts:
            return {"status": "skipped", "reason": "Signal alerts disabled"}

        channels = list(prefs.channels or ["web"])
        if prefs.email_enabled and "email" not in channels:
            channels.append("email")
        if prefs.telegram_chat_id and "telegram" not in channels:
            channels.append("telegram")

        title = f"{signal.get('direction')} {signal.get('symbol')} — {(signal.get('confidence', 0) * 100):.0f}% confidence"
        body = self._format_signal_text(signal)
        return await self._dispatch(user_id, channels, "signal", title, body, signal, user_email, prefs)

    async def send_trade_alert(
        self,
        user_id: UUID,
        user_email: str,
        trade: dict,
    ) -> dict:
        prefs = await self.get_or_create_preferences(user_id)
        if not prefs.trade_alerts:
            return {"status": "skipped", "reason": "Trade alerts disabled"}

        channels = list(prefs.channels or ["web"])
        title = f"Trade {trade.get('status', 'update').upper()}: {trade.get('symbol')} {trade.get('direction')}"
        body = f"Mode: {trade.get('mode')} | Status: {trade.get('status')} | PnL: {trade.get('pnl', 'N/A')}"
        return await self._dispatch(user_id, channels, "trade", title, body, trade, user_email, prefs)

    async def send_risk_alert(
        self,
        user_id: UUID,
        user_email: str,
        message: str,
    ) -> dict:
        prefs = await self.get_or_create_preferences(user_id)
        if not prefs.risk_alerts:
            return {"status": "skipped", "reason": "Risk alerts disabled"}

        channels = list(prefs.channels or ["web"])
        title = "Risk Alert"
        body = message
        return await self._dispatch(user_id, channels, "risk", title, body, {"message": message}, user_email, prefs)

    async def _dispatch(
        self,
        user_id: UUID,
        channels: list[str],
        alert_type: str,
        title: str,
        body: str,
        payload: dict,
        user_email: str,
        prefs: NotificationPreference,
    ) -> dict:
        results = {}

        if "web" in channels:
            notification = Notification(
                user_id=user_id,
                channel="web",
                title=title,
                body=body,
                payload={**payload, "type": alert_type},
            )
            self.db.add(notification)
            await self.db.flush()
            await self._publish_web(user_id, {
                "id": str(notification.id),
                "title": title,
                "body": body,
                "type": alert_type,
                "payload": payload,
                "sent_at": notification.sent_at.isoformat(),
            })
            results["web"] = {"status": "sent", "id": str(notification.id)}

        telegram_chat = (
            prefs.telegram_chat_id
            or settings.telegram_default_chat_id
            or settings.telegram_chat_id
        )
        if "telegram" in channels and telegram_chat:
            md_body = self._format_signal_markdown(title, body, payload)
            results["telegram"] = await self._send_telegram(telegram_chat, md_body)

        if "email" in channels and prefs.email_enabled and user_email:
            results["email"] = await self._send_email(user_email, title, body)

        return results

    async def _publish_web(self, user_id: UUID, data: dict) -> None:
        try:
            redis = aioredis.from_url(settings.redis_url, decode_responses=True)
            channel = f"notifications:user:{user_id}"
            await redis.publish(channel, json.dumps(data))
            await redis.aclose()
        except Exception as exc:
            logger.warning("Redis publish failed: %s", exc)

    def _format_signal_text(self, signal: dict) -> str:
        asset = signal.get("asset_class", "forex")
        return (
            f"{signal.get('symbol')} ({asset}) | {signal.get('direction')} | "
            f"Confidence: {signal.get('confidence', 0) * 100:.1f}%\n"
            f"Entry: {signal.get('entry_price')} | SL: {signal.get('stop_loss')} | TP: {signal.get('take_profit')}\n"
            f"{signal.get('rationale', '')[:300]}"
        )

    def _format_signal_markdown(self, title: str, body: str, payload: dict) -> str:
        return (
            f"🔔 *ForexFlow — {title}*\n\n"
            f"{body.replace('|', '·')}\n\n"
            f"_Timeframe: {payload.get('timeframe', 'N/A')}_"
        )

    async def _send_telegram(self, chat_id: str, message: str) -> dict:
        if not settings.telegram_bot_token:
            return {"status": "skipped", "reason": "No bot token configured"}
        url = f"https://api.telegram.org/bot{settings.telegram_bot_token}/sendMessage"
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.post(url, json={
                    "chat_id": chat_id,
                    "text": message,
                    "parse_mode": "Markdown",
                })
                if resp.status_code != 200:
                    return {"status": "failed", "detail": resp.text[:200]}
                return {"status": "sent"}
        except Exception as exc:
            return {"status": "failed", "detail": str(exc)}

    async def _send_email(self, to: str, subject: str, body: str) -> dict:
        if not settings.smtp_host or not settings.smtp_user:
            logger.info("Email queued (SMTP not configured): to=%s subject=%s", to, subject)
            return {"status": "skipped", "reason": "SMTP not configured"}

        try:
            import aiosmtplib
            from email.mime.text import MIMEText

            msg = MIMEText(body)
            msg["Subject"] = f"ForexFlow: {subject}"
            msg["From"] = settings.smtp_from
            msg["To"] = to

            await aiosmtplib.send(
                msg,
                hostname=settings.smtp_host,
                port=settings.smtp_port,
                username=settings.smtp_user,
                password=settings.smtp_password,
                start_tls=True,
            )
            return {"status": "sent", "to": to}
        except Exception as exc:
            logger.warning("Email send failed: %s", exc)
            return {"status": "failed", "detail": str(exc)}

    async def list_notifications(self, user_id: UUID, limit: int = 30, unread_only: bool = False) -> list[Notification]:
        query = (
            select(Notification)
            .where(Notification.user_id == user_id)
            .order_by(Notification.sent_at.desc())
            .limit(limit)
        )
        if unread_only:
            query = query.where(Notification.is_read == False)
        result = await self.db.execute(query)
        return list(result.scalars().all())

    async def unread_count(self, user_id: UUID) -> int:
        result = await self.db.execute(
            select(func.count()).select_from(Notification).where(
                Notification.user_id == user_id,
                Notification.is_read == False,
            )
        )
        return result.scalar() or 0

    async def mark_read(self, user_id: UUID, notification_id: UUID) -> bool:
        result = await self.db.execute(
            select(Notification).where(
                Notification.id == notification_id,
                Notification.user_id == user_id,
            )
        )
        notification = result.scalar_one_or_none()
        if not notification:
            return False
        notification.is_read = True
        await self.db.flush()
        return True

    async def mark_all_read(self, user_id: UUID) -> int:
        result = await self.db.execute(
            select(Notification).where(Notification.user_id == user_id, Notification.is_read == False)
        )
        notifications = result.scalars().all()
        for n in notifications:
            n.is_read = True
        await self.db.flush()
        return len(notifications)

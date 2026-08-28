"""Economic calendar API."""

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.schemas import CalendarEventResponse
from app.models.user import EconomicEvent, User

router = APIRouter(prefix="/calendar", tags=["Calendar"])

SEED = [
    ("Non-Farm Payrolls", "USD", "high", "180K", "175K"),
    ("ECB Interest Rate Decision", "EUR", "high", "4.25%", "4.50%"),
    ("GDP (QoQ)", "GBP", "medium", "0.2%", "0.1%"),
    ("ISM Manufacturing PMI", "USD", "medium", "49.5", "48.7"),
    ("Core CPI (YoY)", "USD", "high", "3.1%", "3.3%"),
]


@router.get("/events", response_model=list[CalendarEventResponse])
async def list_events(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(EconomicEvent).order_by(EconomicEvent.event_time.asc()).limit(20))
    events = result.scalars().all()
    if events:
        return events

    now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    seeded = []
    for i, (name, currency, impact, forecast, previous) in enumerate(SEED):
        event = EconomicEvent(
            event_name=name,
            currency=currency,
            impact=impact,
            forecast=forecast,
            previous=previous,
            event_time=now + timedelta(hours=2 + i * 3),
            source="seed",
        )
        db.add(event)
        seeded.append(event)
    await db.flush()
    return seeded

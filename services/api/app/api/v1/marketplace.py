"""Strategy marketplace API."""

from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.schemas import StrategyResponse
from app.models.user import Strategy, StrategySubscription, User

router = APIRouter(prefix="/marketplace", tags=["Marketplace"])

SEED = [
    ("Trend Rider Pro", "Multi-timeframe trend following with ATR stops.", "29", "4.8", 342),
    ("Scalp Master", "Mean-reversion scalps on liquid FX pairs.", "19", "4.5", 189),
    ("Swing Force", "4h swing setups with volume confirmation.", "49", "4.9", 567),
]


async def _ensure_seed(db: AsyncSession) -> None:
    result = await db.execute(select(Strategy).where(Strategy.is_marketplace == True).limit(1))
    if result.scalar_one_or_none():
        return
    for name, desc, price, rating, subs in SEED:
        db.add(
            Strategy(
                name=name,
                description=desc,
                is_public=True,
                is_marketplace=True,
                price=Decimal(price),
                rating=Decimal(rating),
                total_subscribers=subs,
                config={"win_rate": 0.65},
            )
        )
    await db.flush()


@router.get("/", response_model=list[StrategyResponse])
async def list_strategies(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    await _ensure_seed(db)
    result = await db.execute(
        select(Strategy).where(Strategy.is_marketplace == True).order_by(Strategy.rating.desc())
    )
    items = result.scalars().all()
    return [
        StrategyResponse(
            id=s.id,
            name=s.name,
            description=s.description,
            author="Trigga FX",
            price=float(s.price or 0),
            rating=float(s.rating or 0),
            subscribers=s.total_subscribers or 0,
            win_rate=float((s.config or {}).get("win_rate") or 0.65),
        )
        for s in items
    ]


@router.post("/{strategy_id}/subscribe", response_model=StrategyResponse)
async def subscribe(strategy_id: UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Strategy).where(Strategy.id == strategy_id, Strategy.is_marketplace == True)
    )
    strategy = result.scalar_one_or_none()
    if not strategy:
        raise HTTPException(status_code=404, detail="Strategy not found")
    existing = await db.execute(
        select(StrategySubscription).where(
            StrategySubscription.user_id == user.id,
            StrategySubscription.strategy_id == strategy.id,
        )
    )
    if existing.scalar_one_or_none():
        return StrategyResponse(
            id=strategy.id,
            name=strategy.name,
            description=strategy.description,
            author="Trigga FX",
            price=float(strategy.price or 0),
            rating=float(strategy.rating or 0),
            subscribers=strategy.total_subscribers or 0,
            win_rate=float((strategy.config or {}).get("win_rate") or 0.65),
        )
    db.add(StrategySubscription(user_id=user.id, strategy_id=strategy.id))
    strategy.total_subscribers = (strategy.total_subscribers or 0) + 1
    await db.flush()
    return StrategyResponse(
        id=strategy.id,
        name=strategy.name,
        description=strategy.description,
        author="Trigga FX",
        price=float(strategy.price or 0),
        rating=float(strategy.rating or 0),
        subscribers=strategy.total_subscribers or 0,
        win_rate=float((strategy.config or {}).get("win_rate") or 0.65),
    )

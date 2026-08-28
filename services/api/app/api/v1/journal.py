"""Trade journal API."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.schemas import JournalCreate, JournalResponse
from app.models.user import JournalEntry, Trade, User

router = APIRouter(prefix="/journal", tags=["Journal"])


@router.get("/", response_model=list[JournalResponse])
async def list_entries(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(JournalEntry).where(JournalEntry.user_id == user.id).order_by(JournalEntry.created_at.desc())
    )
    return result.scalars().all()


@router.post("/", response_model=JournalResponse)
async def create_entry(
    data: JournalCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if data.trade_id:
        owned = await db.execute(
            select(Trade).where(Trade.id == data.trade_id, Trade.user_id == user.id)
        )
        if not owned.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Trade not found")
    entry = JournalEntry(
        user_id=user.id,
        trade_id=data.trade_id,
        title=data.title,
        content=data.content,
        mood=data.mood,
        tags=data.tags,
    )
    db.add(entry)
    await db.flush()
    return entry

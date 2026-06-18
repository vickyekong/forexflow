"""Signal generation API routes for forex and stocks."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.schemas import SignalGenerateRequest, SignalResponse
from app.models.user import Signal, User
from app.services.ai.ml_predictor import MLPredictor
from app.services.ai.signal_engine import SignalEngine
from app.services.instruments.resolver import InstrumentResolver
from app.services.market_data.engine import get_market_engine
from app.services.notifications.service import NotificationService

router = APIRouter(prefix="/signals", tags=["Signals"])
settings = get_settings()


@router.post("/generate", response_model=SignalResponse)
async def generate_signal(
    data: SignalGenerateRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    asset_class = data.asset_class if data.asset_class in ("forex", "stock") else "forex"
    resolver = InstrumentResolver(db)
    try:
        instrument = await resolver.resolve(data.symbol, asset_class)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

    market = get_market_engine(asset_class)
    df = await market.get_candles(instrument.symbol, data.timeframe, count=250)

    ml = MLPredictor(settings.ml_model_path)
    ml_prediction = ml.predict(df, instrument.symbol)

    engine = SignalEngine(confidence_threshold=settings.ml_confidence_threshold)
    result = engine.generate(df, ml_prediction, asset_class=asset_class)

    signal = Signal(
        user_id=user.id,
        asset_class=asset_class,
        pair_id=instrument.id if asset_class == "forex" else None,
        stock_id=instrument.id if asset_class == "stock" else None,
        direction=result.direction,
        confidence=result.confidence,
        entry_price=result.entry_price,
        stop_loss=result.stop_loss,
        take_profit=result.take_profit,
        timeframe=data.timeframe,
        rationale=result.rationale,
        indicators_snapshot=result.indicators,
        ml_model_version=ml_prediction.get("model"),
        is_filtered=result.is_filtered,
        filter_reason=result.filter_reason,
    )
    db.add(signal)
    await db.flush()

    notifier = NotificationService(db)
    await notifier.send_signal_alert(
        user_id=user.id,
        user_email=user.email,
        signal={
            "symbol": instrument.symbol,
            "asset_class": asset_class,
            "direction": result.direction,
            "confidence": result.confidence,
            "entry_price": result.entry_price,
            "stop_loss": result.stop_loss,
            "take_profit": result.take_profit,
            "timeframe": data.timeframe,
            "rationale": result.rationale,
        },
    )

    return SignalResponse(
        id=signal.id,
        symbol=instrument.symbol,
        asset_class=asset_class,
        direction=result.direction,
        confidence=result.confidence,
        entry_price=result.entry_price,
        stop_loss=result.stop_loss,
        take_profit=result.take_profit,
        timeframe=data.timeframe,
        rationale=result.rationale,
        indicators=result.indicators,
        created_at=signal.created_at,
    )


@router.get("/", response_model=list[SignalResponse])
async def list_signals(
    limit: int = 20,
    asset_class: str | None = None,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    resolver = InstrumentResolver(db)
    query = select(Signal).where(Signal.user_id == user.id).order_by(Signal.created_at.desc()).limit(limit)
    if asset_class in ("forex", "stock"):
        query = query.where(Signal.asset_class == asset_class)

    result = await db.execute(query)
    signals = result.scalars().all()

    responses = []
    for s in signals:
        symbol = await resolver.symbol_for_signal(s)
        responses.append(SignalResponse(
            id=s.id,
            symbol=symbol,
            asset_class=s.asset_class or "forex",
            direction=s.direction,
            confidence=float(s.confidence),
            entry_price=float(s.entry_price) if s.entry_price else None,
            stop_loss=float(s.stop_loss) if s.stop_loss else None,
            take_profit=float(s.take_profit) if s.take_profit else None,
            timeframe=s.timeframe,
            rationale=s.rationale,
            indicators=s.indicators_snapshot,
            created_at=s.created_at,
        ))
    return responses

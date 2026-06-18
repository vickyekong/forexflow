"""Live market data stream — publishes ticks to Redis for WebSocket clients."""

import asyncio
import json
import logging
import time

import redis.asyncio as aioredis

from app.core.config import get_settings
from app.services.market_data.engine import MarketDataEngine
from app.services.market_data.stocks import StockMarketDataEngine

logger = logging.getLogger(__name__)
settings = get_settings()

FOREX_SYMBOLS = ["EUR/USD", "GBP/USD", "USD/JPY", "AUD/USD"]
STOCK_SYMBOLS = ["AAPL", "NVDA", "TSLA", "SPY"]


class LiveMarketStream:
    """Periodically fetches market overview and publishes tick updates to Redis."""

    def __init__(self):
        self._task: asyncio.Task | None = None
        self._running = False

    async def start(self) -> None:
        if self._running:
            return
        self._running = True
        self._task = asyncio.create_task(self._run())
        logger.info("Live market stream started (interval=%ss)", settings.market_stream_interval_sec)

    async def stop(self) -> None:
        self._running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
        logger.info("Live market stream stopped")

    async def _run(self) -> None:
        redis = aioredis.from_url(settings.redis_url, decode_responses=True)
        forex_engine = MarketDataEngine()
        stock_engine = StockMarketDataEngine()

        while self._running:
            try:
                forex_data = await forex_engine.get_multi_pair_overview(FOREX_SYMBOLS)
                stock_data = await stock_engine.get_overview(STOCK_SYMBOLS)

                for item in forex_data:
                    tick = {
                        "symbol": item["symbol"],
                        "asset_class": "forex",
                        "bid": item["bid"],
                        "ask": item["ask"],
                        "spread": item["spread"],
                        "change_pct": item["change_pct"],
                        "trend": item["trend"],
                        "ts": int(time.time() * 1000),
                    }
                    await redis.publish("market:ticks", json.dumps(tick))

                for item in stock_data:
                    tick = {
                        "symbol": item["symbol"],
                        "asset_class": "stock",
                        "bid": item["bid"],
                        "ask": item["ask"],
                        "spread": item["spread"],
                        "change_pct": item["change_pct"],
                        "trend": item["trend"],
                        "volume": item.get("volume", 0),
                        "ts": int(time.time() * 1000),
                    }
                    await redis.publish("market:ticks", json.dumps(tick))

                await redis.publish("market:overview", json.dumps({
                    "forex": forex_data,
                    "stocks": stock_data,
                }))
            except Exception as exc:
                logger.warning("Market stream error: %s", exc)

            await asyncio.sleep(settings.market_stream_interval_sec)

        await redis.aclose()


live_market_stream = LiveMarketStream()

"""Stock market data providers."""

from datetime import datetime

import httpx
import numpy as np
import pandas as pd

from app.core.config import get_settings
from app.services.market_data.engine import MarketDataProvider, TIMEFRAMES

settings = get_settings()

STOCK_BASE_PRICES = {
    "AAPL": 189.50, "MSFT": 415.20, "GOOGL": 175.80, "AMZN": 185.40,
    "TSLA": 248.30, "NVDA": 875.60, "META": 505.20, "JPM": 198.70,
    "V": 278.40, "SPY": 528.90,
}


class AlphaVantageStockProvider(MarketDataProvider):
    BASE_URL = "https://www.alphavantage.co/query"

    async def get_candles(self, symbol: str, timeframe: str, count: int = 200) -> pd.DataFrame:
        if not settings.alpha_vantage_api_key:
            return self._generate_synthetic(symbol, timeframe, count)

        if timeframe == "1d":
            params = {
                "function": "TIME_SERIES_DAILY",
                "symbol": symbol.upper(),
                "outputsize": "compact" if count <= 100 else "full",
                "apikey": settings.alpha_vantage_api_key,
            }
        else:
            interval = {"1m": "1min", "5m": "5min", "15m": "15min", "1h": "60min"}.get(timeframe, "60min")
            params = {
                "function": "TIME_SERIES_INTRADAY",
                "symbol": symbol.upper(),
                "interval": interval,
                "outputsize": "compact",
                "apikey": settings.alpha_vantage_api_key,
            }

        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.get(self.BASE_URL, params=params)
            data = resp.json()

        key = next((k for k in data if "Time Series" in k), None)
        if not key:
            return self._generate_synthetic(symbol, timeframe, count)

        rows = []
        for ts, vals in list(data[key].items())[:count]:
            rows.append({
                "time": pd.Timestamp(ts),
                "open": float(vals["1. open"]),
                "high": float(vals["2. high"]),
                "low": float(vals["3. low"]),
                "close": float(vals["4. close"]),
                "volume": float(vals.get("5. volume", vals.get("6. volume", 0))),
            })
        df = pd.DataFrame(sorted(rows, key=lambda r: r["time"]))
        return df.tail(count).reset_index(drop=True)

    async def get_tick(self, symbol: str) -> dict:
        df = await self.get_candles(symbol, "1m", 1)
        price = float(df["close"].iloc[-1])
        spread = 0.02
        return {"bid": price - spread / 2, "ask": price + spread / 2, "spread": spread, "last": price}

    def _generate_synthetic(self, symbol: str, timeframe: str, count: int) -> pd.DataFrame:
        base = STOCK_BASE_PRICES.get(symbol.upper(), 100.0)
        volatility = 0.008
        minutes = TIMEFRAMES.get(timeframe, 60)
        times = pd.date_range(end=datetime.utcnow(), periods=count, freq=f"{minutes}min")
        returns = np.random.normal(0, volatility, count)
        prices = base * np.cumprod(1 + returns)
        df = pd.DataFrame({
            "time": times,
            "open": prices,
            "high": prices * (1 + np.abs(np.random.normal(0, volatility / 2, count))),
            "low": prices * (1 - np.abs(np.random.normal(0, volatility / 2, count))),
            "close": prices * (1 + np.random.normal(0, volatility / 3, count)),
            "volume": np.random.randint(100000, 5000000, count).astype(float),
        })
        df["high"] = df[["open", "high", "close"]].max(axis=1)
        df["low"] = df[["open", "low", "close"]].min(axis=1)
        return df


class StockMarketDataEngine:
    """Stock-specific market data facade."""

    DEFAULT_SYMBOLS = list(STOCK_BASE_PRICES.keys())

    def __init__(self):
        self.provider = AlphaVantageStockProvider()

    async def get_candles(self, symbol: str, timeframe: str = "1h", count: int = 200) -> pd.DataFrame:
        return await self.provider.get_candles(symbol.upper(), timeframe, count)

    async def get_tick(self, symbol: str) -> dict:
        return await self.provider.get_tick(symbol.upper())

    async def get_overview(self, symbols: list[str] | None = None) -> list[dict]:
        import asyncio
        syms = symbols or self.DEFAULT_SYMBOLS
        return await asyncio.gather(*[self._symbol_overview(s) for s in syms])

    async def _symbol_overview(self, symbol: str) -> dict:
        tick = await self.get_tick(symbol)
        df = await self.get_candles(symbol, "1h", 24)
        change_pct = 0.0
        trend = "neutral"
        if len(df) >= 2:
            change_pct = ((df["close"].iloc[-1] - df["close"].iloc[0]) / df["close"].iloc[0]) * 100
            trend = "bullish" if change_pct > 0.3 else "bearish" if change_pct < -0.3 else "neutral"
        mid = (tick["bid"] + tick["ask"]) / 2
        return {
            "symbol": symbol.upper(),
            "asset_class": "stock",
            "bid": tick["bid"],
            "ask": tick["ask"],
            "spread": tick["spread"],
            "change_pct": round(change_pct, 3),
            "trend": trend,
            "mid": mid,
            "volume": float(df["volume"].iloc[-1]) if len(df) else 0,
        }

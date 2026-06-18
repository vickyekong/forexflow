"""Market data engine — unified adapter for multiple forex data providers."""

import asyncio
from abc import ABC, abstractmethod
from datetime import datetime, timedelta
from typing import Optional

import httpx
import numpy as np
import pandas as pd

from app.core.config import get_settings

settings = get_settings()

TIMEFRAMES = {"1m": 1, "5m": 5, "15m": 15, "1h": 60, "4h": 240, "1d": 1440}


class MarketDataProvider(ABC):
    @abstractmethod
    async def get_candles(self, symbol: str, timeframe: str, count: int = 200) -> pd.DataFrame:
        pass

    @abstractmethod
    async def get_tick(self, symbol: str) -> dict:
        pass


class OANDAProvider(MarketDataProvider):
    BASE_URL = {
        "practice": "https://api-fxpractice.oanda.com",
        "live": "https://api-fxtrade.oanda.com",
    }

    def __init__(self):
        self.api_key = settings.oanda_api_key
        self.base_url = self.BASE_URL.get(settings.oanda_env, self.BASE_URL["practice"])

    async def get_candles(self, symbol: str, timeframe: str, count: int = 200) -> pd.DataFrame:
        if not self.api_key:
            return self._generate_synthetic(symbol, timeframe, count)

        instrument = symbol.replace("/", "_")
        granularity = {"1m": "M1", "5m": "M5", "15m": "M15", "1h": "H1", "4h": "H4", "1d": "D"}.get(timeframe, "H1")

        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"{self.base_url}/v3/instruments/{instrument}/candles",
                headers={"Authorization": f"Bearer {self.api_key}"},
                params={"granularity": granularity, "count": count, "price": "M"},
            )
            resp.raise_for_status()
            candles = resp.json()["candles"]

        rows = []
        for c in candles:
            if not c["complete"]:
                continue
            mid = c["mid"]
            rows.append({
                "time": pd.Timestamp(c["time"]),
                "open": float(mid["o"]),
                "high": float(mid["h"]),
                "low": float(mid["l"]),
                "close": float(mid["c"]),
                "volume": float(c.get("volume", 0)),
            })
        return pd.DataFrame(rows)

    async def get_tick(self, symbol: str) -> dict:
        if not self.api_key:
            df = self._generate_synthetic(symbol, "1m", 1)
            price = float(df["close"].iloc[-1])
            spread = 0.00015 if "JPY" not in symbol else 0.015
            return {"bid": price - spread / 2, "ask": price + spread / 2, "spread": spread}

        instrument = symbol.replace("/", "_")
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"{self.base_url}/v3/accounts/{settings.oanda_account_id}/pricing",
                headers={"Authorization": f"Bearer {self.api_key}"},
                params={"instruments": instrument},
            )
            resp.raise_for_status()
            price = resp.json()["prices"][0]
            bid = float(price["bids"][0]["price"])
            ask = float(price["asks"][0]["price"])
            return {"bid": bid, "ask": ask, "spread": ask - bid}

    def _generate_synthetic(self, symbol: str, timeframe: str, count: int) -> pd.DataFrame:
        """Generate realistic synthetic OHLC for demo/dev when no API key configured."""
        base_prices = {
            "EUR/USD": 1.0850, "GBP/USD": 1.2650, "USD/JPY": 149.50,
            "USD/CHF": 0.8850, "AUD/USD": 0.6550, "USD/CAD": 1.3550,
        }
        base = base_prices.get(symbol, 1.0)
        volatility = 0.0005 if "JPY" not in symbol else 0.05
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
            "volume": np.random.randint(100, 5000, count).astype(float),
        })
        df["high"] = df[["open", "high", "close"]].max(axis=1)
        df["low"] = df[["open", "low", "close"]].min(axis=1)
        return df


class AlphaVantageProvider(MarketDataProvider):
    BASE_URL = "https://www.alphavantage.co/query"

    async def get_candles(self, symbol: str, timeframe: str, count: int = 200) -> pd.DataFrame:
        if not settings.alpha_vantage_api_key:
            return OANDAProvider()._generate_synthetic(symbol, timeframe, count)

        from_symbol, to_symbol = symbol.split("/")
        interval = {"1m": "1min", "5m": "5min", "15m": "15min", "1h": "60min", "1d": "daily"}.get(timeframe, "60min")
        function = "FX_INTRADAY" if timeframe != "1d" else "FX_DAILY"

        params = {
            "function": function,
            "from_symbol": from_symbol,
            "to_symbol": to_symbol,
            "apikey": settings.alpha_vantage_api_key,
        }
        if function == "FX_INTRADAY":
            params["interval"] = interval

        async with httpx.AsyncClient() as client:
            resp = await client.get(self.BASE_URL, params=params)
            data = resp.json()

        key = next((k for k in data if "Time Series" in k or "FX" in k), None)
        if not key:
            return OANDAProvider()._generate_synthetic(symbol, timeframe, count)

        rows = []
        for ts, vals in list(data[key].items())[:count]:
            rows.append({
                "time": pd.Timestamp(ts),
                "open": float(vals.get("1. open", vals.get("1. Open", 0))),
                "high": float(vals.get("2. high", vals.get("2. High", 0))),
                "low": float(vals.get("3. low", vals.get("3. Low", 0))),
                "close": float(vals.get("4. close", vals.get("4. Close", 0))),
                "volume": 0,
            })
        return pd.DataFrame(sorted(rows, key=lambda r: r["time"]))

    async def get_tick(self, symbol: str) -> dict:
        df = await self.get_candles(symbol, "1m", 1)
        price = float(df["close"].iloc[-1])
        spread = 0.0002
        return {"bid": price - spread / 2, "ask": price + spread / 2, "spread": spread}


class MarketDataEngine:
    """Unified market data facade with provider fallback chain."""

    def __init__(self):
        self.providers: list[MarketDataProvider] = [
            OANDAProvider(),
            AlphaVantageProvider(),
        ]

    async def get_candles(self, symbol: str, timeframe: str = "1h", count: int = 200) -> pd.DataFrame:
        for provider in self.providers:
            try:
                df = await provider.get_candles(symbol, timeframe, count)
                if not df.empty:
                    return df
            except Exception:
                continue
        return OANDAProvider()._generate_synthetic(symbol, timeframe, count)

    async def get_tick(self, symbol: str) -> dict:
        for provider in self.providers:
            try:
                return await provider.get_tick(symbol)
            except Exception:
                continue
        return {"bid": 0, "ask": 0, "spread": 0}

    async def get_multi_pair_overview(self, symbols: list[str]) -> list[dict]:
        tasks = [self._pair_overview(s) for s in symbols]
        return await asyncio.gather(*tasks)

    async def _pair_overview(self, symbol: str) -> dict:
        tick = await self.get_tick(symbol)
        df = await self.get_candles(symbol, "1h", 24)
        change_pct = 0.0
        trend = "neutral"
        if len(df) >= 2:
            change_pct = ((df["close"].iloc[-1] - df["close"].iloc[0]) / df["close"].iloc[0]) * 100
            trend = "bullish" if change_pct > 0.1 else "bearish" if change_pct < -0.1 else "neutral"
        mid = (tick["bid"] + tick["ask"]) / 2
        return {
            "symbol": symbol,
            "asset_class": "forex",
            "bid": tick["bid"],
            "ask": tick["ask"],
            "spread": tick["spread"],
            "change_pct": round(change_pct, 3),
            "trend": trend,
            "mid": mid,
        }


def get_market_engine(asset_class: str = "forex"):
    """Return the appropriate market data engine for the asset class."""
    if asset_class == "stock":
        from app.services.market_data.stocks import StockMarketDataEngine
        return StockMarketDataEngine()
    return MarketDataEngine()

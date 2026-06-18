"""Technical indicator calculations."""

from dataclasses import dataclass
from typing import Optional

import numpy as np
import pandas as pd
import ta


@dataclass
class IndicatorSnapshot:
    rsi: float
    macd: float
    macd_signal: float
    macd_histogram: float
    sma_20: float
    sma_50: float
    sma_200: float
    ema_12: float
    ema_26: float
    bb_upper: float
    bb_middle: float
    bb_lower: float
    atr: float
    trend: str
    volatility: str
    support: float
    resistance: float

    def to_dict(self) -> dict:
        return {
            "rsi": round(self.rsi, 2),
            "macd": round(self.macd, 6),
            "macd_signal": round(self.macd_signal, 6),
            "macd_histogram": round(self.macd_histogram, 6),
            "sma_20": round(self.sma_20, 5),
            "sma_50": round(self.sma_50, 5),
            "sma_200": round(self.sma_200, 5),
            "ema_12": round(self.ema_12, 5),
            "ema_26": round(self.ema_26, 5),
            "bb_upper": round(self.bb_upper, 5),
            "bb_middle": round(self.bb_middle, 5),
            "bb_lower": round(self.bb_lower, 5),
            "atr": round(self.atr, 5),
            "trend": self.trend,
            "volatility": self.volatility,
            "support": round(self.support, 5),
            "resistance": round(self.resistance, 5),
        }


class IndicatorEngine:
    """Compute technical indicators from OHLC DataFrame."""

    @staticmethod
    def compute(df: pd.DataFrame) -> IndicatorSnapshot:
        close = df["close"]
        high = df["high"]
        low = df["low"]

        rsi = ta.momentum.RSIIndicator(close, window=14).rsi().iloc[-1]
        macd_ind = ta.trend.MACD(close)
        bb = ta.volatility.BollingerBands(close, window=20)
        atr = ta.volatility.AverageTrueRange(high, low, close, window=14).average_true_range().iloc[-1]

        sma_20 = close.rolling(20).mean().iloc[-1]
        sma_50 = close.rolling(50).mean().iloc[-1]
        sma_200 = close.rolling(200).mean().iloc[-1] if len(close) >= 200 else sma_50

        current = close.iloc[-1]
        trend = IndicatorEngine._detect_trend(current, sma_20, sma_50, sma_200)
        volatility = "high" if atr / current > 0.002 else "normal" if atr / current > 0.001 else "low"

        support = low.rolling(20).min().iloc[-1]
        resistance = high.rolling(20).max().iloc[-1]

        return IndicatorSnapshot(
            rsi=float(rsi) if not np.isnan(rsi) else 50.0,
            macd=float(macd_ind.macd().iloc[-1]),
            macd_signal=float(macd_ind.macd_signal().iloc[-1]),
            macd_histogram=float(macd_ind.macd_diff().iloc[-1]),
            sma_20=float(sma_20),
            sma_50=float(sma_50),
            sma_200=float(sma_200),
            ema_12=float(ta.trend.EMAIndicator(close, window=12).ema_indicator().iloc[-1]),
            ema_26=float(ta.trend.EMAIndicator(close, window=26).ema_indicator().iloc[-1]),
            bb_upper=float(bb.bollinger_hband().iloc[-1]),
            bb_middle=float(bb.bollinger_mavg().iloc[-1]),
            bb_lower=float(bb.bollinger_lband().iloc[-1]),
            atr=float(atr),
            trend=trend,
            volatility=volatility,
            support=float(support),
            resistance=float(resistance),
        )

    @staticmethod
    def _detect_trend(price: float, sma_20: float, sma_50: float, sma_200: float) -> str:
        if price > sma_20 > sma_50 > sma_200:
            return "strong_bullish"
        if price > sma_20 > sma_50:
            return "bullish"
        if price < sma_20 < sma_50 < sma_200:
            return "strong_bearish"
        if price < sma_20 < sma_50:
            return "bearish"
        return "neutral"

    @staticmethod
    def detect_candlestick_pattern(df: pd.DataFrame) -> Optional[str]:
        """Detect common reversal/continuation patterns on last 3 candles."""
        if len(df) < 3:
            return None
        o, h, l, c = df.iloc[-1]["open"], df.iloc[-1]["high"], df.iloc[-1]["low"], df.iloc[-1]["close"]
        body = abs(c - o)
        range_ = h - l
        if range_ == 0:
            return None
        upper_wick = h - max(o, c)
        lower_wick = min(o, c) - l

        if body / range_ < 0.1:
            return "doji"
        if lower_wick > 2 * body and upper_wick < body:
            return "hammer"
        if upper_wick > 2 * body and lower_wick < body:
            return "shooting_star"
        prev = df.iloc[-2]
        if prev["close"] < prev["open"] and c > o and c > prev["open"] and o < prev["close"]:
            return "bullish_engulfing"
        if prev["close"] > prev["open"] and c < o and c < prev["open"] and o > prev["close"]:
            return "bearish_engulfing"
        return None

"""AI signal generation engine combining technical analysis and ML ensemble."""

from dataclasses import dataclass
from decimal import Decimal
from typing import Optional

import numpy as np
import pandas as pd

from app.services.ai.indicators import IndicatorEngine, IndicatorSnapshot


@dataclass
class SignalResult:
    direction: str  # BUY, SELL, HOLD
    confidence: float
    entry_price: float
    stop_loss: float
    take_profit: float
    take_profit_2: Optional[float]
    rationale: str
    indicators: dict
    is_filtered: bool = False
    filter_reason: Optional[str] = None


class SignalEngine:
    """
    Multi-factor signal generator:
    1. Technical indicator scoring
    2. Price action pattern detection
    3. ML ensemble prediction (when model available)
    4. Risk/volatility filtering
    """

    WEIGHTS = {
        "trend": 0.25,
        "momentum": 0.20,
        "macd": 0.15,
        "bollinger": 0.10,
        "pattern": 0.10,
        "ml": 0.20,
    }

    def __init__(self, confidence_threshold: float = 0.65):
        self.confidence_threshold = confidence_threshold
        self.indicator_engine = IndicatorEngine()

    def generate(self, df: pd.DataFrame, ml_prediction: Optional[dict] = None, asset_class: str = "forex") -> SignalResult:
        indicators = self.indicator_engine.compute(df)
        pattern = self.indicator_engine.detect_candlestick_pattern(df)
        current_price = float(df["close"].iloc[-1])
        precision = 2 if asset_class == "stock" else 5

        scores = {
            "trend": self._score_trend(indicators),
            "momentum": self._score_momentum(indicators),
            "macd": self._score_macd(indicators),
            "bollinger": self._score_bollinger(indicators, current_price),
            "pattern": self._score_pattern(pattern),
            "ml": self._score_ml(ml_prediction),
        }

        weighted_score = sum(scores[k] * self.WEIGHTS[k] for k in scores)
        direction, confidence = self._resolve_direction(weighted_score, scores)

        atr = indicators.atr
        stop_loss, take_profit, take_profit_2 = self._calculate_levels(
            direction, current_price, atr, indicators
        )

        rationale = self._build_rationale(direction, indicators, pattern, scores, ml_prediction, asset_class)
        is_filtered, filter_reason = self._apply_filters(indicators, direction, confidence)

        if is_filtered:
            direction = "HOLD"
            confidence = min(confidence, 0.5)

        return SignalResult(
            direction=direction,
            confidence=round(confidence, 4),
            entry_price=round(current_price, precision),
            stop_loss=round(stop_loss, precision),
            take_profit=round(take_profit, precision),
            take_profit_2=round(take_profit_2, precision) if take_profit_2 else None,
            rationale=rationale,
            indicators=indicators.to_dict(),
            is_filtered=is_filtered,
            filter_reason=filter_reason,
        )

    def _score_trend(self, ind: IndicatorSnapshot) -> float:
        mapping = {
            "strong_bullish": 1.0, "bullish": 0.6, "neutral": 0.0,
            "bearish": -0.6, "strong_bearish": -1.0,
        }
        return mapping.get(ind.trend, 0.0)

    def _score_momentum(self, ind: IndicatorSnapshot) -> float:
        if ind.rsi < 30:
            return 0.8
        if ind.rsi > 70:
            return -0.8
        if ind.rsi < 40:
            return 0.3
        if ind.rsi > 60:
            return -0.3
        return 0.0

    def _score_macd(self, ind: IndicatorSnapshot) -> float:
        if ind.macd_histogram > 0 and ind.macd > ind.macd_signal:
            return 0.7
        if ind.macd_histogram < 0 and ind.macd < ind.macd_signal:
            return -0.7
        return 0.0

    def _score_bollinger(self, ind: IndicatorSnapshot, price: float) -> float:
        if price <= ind.bb_lower:
            return 0.6
        if price >= ind.bb_upper:
            return -0.6
        return 0.0

    def _score_pattern(self, pattern: Optional[str]) -> float:
        bullish = {"hammer", "bullish_engulfing", "morning_star"}
        bearish = {"shooting_star", "bearish_engulfing", "evening_star"}
        if pattern in bullish:
            return 0.8
        if pattern in bearish:
            return -0.8
        return 0.0

    def _score_ml(self, ml_prediction: Optional[dict]) -> float:
        if not ml_prediction:
            return 0.0
        direction_map = {"BUY": 1.0, "SELL": -1.0, "HOLD": 0.0}
        return direction_map.get(ml_prediction.get("direction", "HOLD"), 0.0) * ml_prediction.get("confidence", 0.5)

    def _resolve_direction(self, weighted_score: float, scores: dict) -> tuple[str, float]:
        confidence = min(abs(weighted_score), 1.0)
        if weighted_score > 0.15:
            return "BUY", confidence
        if weighted_score < -0.15:
            return "SELL", confidence
        return "HOLD", confidence

    def _calculate_levels(
        self, direction: str, price: float, atr: float, ind: IndicatorSnapshot
    ) -> tuple[float, float, Optional[float]]:
        sl_distance = atr * 1.5
        tp_distance = atr * 2.5
        tp2_distance = atr * 4.0

        if direction == "BUY":
            sl = max(price - sl_distance, ind.support)
            tp = price + tp_distance
            tp2 = price + tp2_distance
        elif direction == "SELL":
            sl = min(price + sl_distance, ind.resistance)
            tp = price - tp_distance
            tp2 = price - tp2_distance
        else:
            sl = price - sl_distance
            tp = price + tp_distance
            tp2 = None

        return sl, tp, tp2

    def _build_rationale(
        self, direction: str, ind: IndicatorSnapshot, pattern: Optional[str],
        scores: dict, ml_prediction: Optional[dict], asset_class: str = "forex",
    ) -> str:
        asset_label = "equity" if asset_class == "stock" else "forex pair"
        parts = [f"Signal: {direction} on {asset_label} based on multi-factor analysis."]
        parts.append(f"Trend is {ind.trend.replace('_', ' ')} with RSI at {ind.rsi:.1f}.")
        if ind.macd_histogram > 0:
            parts.append("MACD histogram is positive, indicating bullish momentum.")
        elif ind.macd_histogram < 0:
            parts.append("MACD histogram is negative, indicating bearish momentum.")
        if pattern:
            parts.append(f"Candlestick pattern detected: {pattern.replace('_', ' ')}.")
        if ind.volatility == "high":
            parts.append("Elevated volatility — wider stops recommended.")
        if ml_prediction:
            parts.append(
                f"ML ensemble ({ml_prediction.get('model', 'ensemble')}) "
                f"predicts {ml_prediction.get('direction')} "
                f"with {ml_prediction.get('confidence', 0)*100:.0f}% confidence."
            )
        return " ".join(parts)

    def _apply_filters(
        self, ind: IndicatorSnapshot, direction: str, confidence: float
    ) -> tuple[bool, Optional[str]]:
        if direction == "HOLD":
            return False, None
        if confidence < self.confidence_threshold:
            return True, f"Confidence {confidence:.2f} below threshold {self.confidence_threshold}"
        if ind.volatility == "high" and confidence < 0.75:
            return True, "High volatility with insufficient confidence"
        if direction == "BUY" and ind.rsi > 75:
            return True, "Overbought RSI — potential fake breakout"
        if direction == "SELL" and ind.rsi < 25:
            return True, "Oversold RSI — potential fake breakdown"
        return False, None

"""ML ensemble predictor — XGBoost + Random Forest + heuristic fallback."""

import json
import os
from pathlib import Path
from typing import Optional

import numpy as np
import pandas as pd

from app.services.ai.indicators import IndicatorEngine


class MLPredictor:
    """
    Ensemble ML predictor. Loads trained models from disk when available;
    falls back to rule-based scoring for MVP.
    """

    MODEL_TYPES = ["xgboost", "random_forest", "lstm"]

    def __init__(self, model_path: str = "/app/models"):
        self.model_path = Path(model_path)
        self.indicator_engine = IndicatorEngine()
        self._models: dict = {}

    def load_models(self, symbol: str) -> None:
        for model_type in self.MODEL_TYPES:
            path = self.model_path / f"{symbol.replace('/', '_')}_{model_type}.json"
            if path.exists() and model_type == "xgboost":
                try:
                    import xgboost as xgb  # optional; not installed on Vercel
                    self._models[f"{symbol}_{model_type}"] = xgb.XGBClassifier()
                    self._models[f"{symbol}_{model_type}"].load_model(str(path))
                except Exception:
                    pass

    def predict(self, df: pd.DataFrame, symbol: str = "EUR/USD") -> dict:
        indicators = self.indicator_engine.compute(df)
        features = self._extract_features(df, indicators)

        if f"{symbol}_xgboost" in self._models:
            return self._ensemble_predict(features, symbol)

        return self._heuristic_predict(indicators, df)

    def _extract_features(self, df: pd.DataFrame, indicators) -> np.ndarray:
        close = df["close"]
        returns = close.pct_change().dropna()
        return np.array([
            indicators.rsi / 100,
            indicators.macd,
            indicators.macd_histogram,
            indicators.atr / close.iloc[-1],
            (close.iloc[-1] - indicators.sma_20) / indicators.sma_20,
            (close.iloc[-1] - indicators.sma_50) / indicators.sma_50,
            returns.std() if len(returns) > 0 else 0,
            returns.iloc[-1] if len(returns) > 0 else 0,
        ]).reshape(1, -1)

    def _ensemble_predict(self, features: np.ndarray, symbol: str) -> dict:
        predictions = []
        model = self._models.get(f"{symbol}_xgboost")
        if model:
            proba = model.predict_proba(features)[0]
            pred_class = model.predict(features)[0]
            direction_map = {0: "SELL", 1: "HOLD", 2: "BUY"}
            predictions.append({
                "direction": direction_map.get(int(pred_class), "HOLD"),
                "confidence": float(max(proba)),
                "model": "xgboost",
            })

        if not predictions:
            return self._heuristic_predict(None, None)

        avg_confidence = np.mean([p["confidence"] for p in predictions])
        buy_votes = sum(1 for p in predictions if p["direction"] == "BUY")
        sell_votes = sum(1 for p in predictions if p["direction"] == "SELL")

        if buy_votes > sell_votes:
            direction = "BUY"
        elif sell_votes > buy_votes:
            direction = "SELL"
        else:
            direction = "HOLD"

        return {"direction": direction, "confidence": float(avg_confidence), "model": "ensemble"}

    def _heuristic_predict(self, indicators, df: Optional[pd.DataFrame]) -> dict:
        if indicators is None:
            return {"direction": "HOLD", "confidence": 0.5, "model": "heuristic"}
        score = 0.0
        if indicators.rsi < 35:
            score += 0.3
        elif indicators.rsi > 65:
            score -= 0.3
        if indicators.macd_histogram > 0:
            score += 0.2
        else:
            score -= 0.2
        if indicators.trend in ("bullish", "strong_bullish"):
            score += 0.3
        elif indicators.trend in ("bearish", "strong_bearish"):
            score -= 0.3

        if score > 0.2:
            return {"direction": "BUY", "confidence": min(0.5 + score, 0.85), "model": "heuristic"}
        if score < -0.2:
            return {"direction": "SELL", "confidence": min(0.5 + abs(score), 0.85), "model": "heuristic"}
        return {"direction": "HOLD", "confidence": 0.5, "model": "heuristic"}

    def record_feedback(self, signal_id: str, outcome: str, pnl: float) -> None:
        """Store trade outcome for continuous model improvement."""
        feedback_path = self.model_path / "feedback.jsonl"
        feedback_path.parent.mkdir(parents=True, exist_ok=True)
        with open(feedback_path, "a") as f:
            f.write(json.dumps({"signal_id": signal_id, "outcome": outcome, "pnl": pnl}) + "\n")

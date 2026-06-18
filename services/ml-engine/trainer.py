"""ML model training pipeline for continuous improvement."""

import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report

try:
    import xgboost as xgb
    HAS_XGB = True
except ImportError:
    HAS_XGB = False


class ModelTrainer:
    """Train XGBoost and Random Forest models on historical forex data."""

    FEATURE_COLUMNS = [
        "rsi", "macd", "macd_hist", "atr_pct", "sma20_dist",
        "sma50_dist", "volatility", "return_1", "return_5",
    ]

    def __init__(self, model_path: str = "/app/models"):
        self.model_path = Path(model_path)
        self.model_path.mkdir(parents=True, exist_ok=True)

    def prepare_features(self, df: pd.DataFrame) -> tuple[np.ndarray, np.ndarray]:
        from ta.momentum import RSIIndicator
        from ta.trend import MACD, SMAIndicator
        from ta.volatility import AverageTrueRange

        close = df["close"]
        features = pd.DataFrame({
            "rsi": RSIIndicator(close, 14).rsi(),
            "macd": MACD(close).macd(),
            "macd_hist": MACD(close).macd_diff(),
            "atr_pct": AverageTrueRange(df["high"], df["low"], close, 14).average_true_range() / close,
            "sma20_dist": (close - SMAIndicator(close, 20).sma_indicator()) / close,
            "sma50_dist": (close - SMAIndicator(close, 50).sma_indicator()) / close,
            "volatility": close.pct_change().rolling(20).std(),
            "return_1": close.pct_change(1),
            "return_5": close.pct_change(5),
        })

        future_return = close.shift(-5) / close - 1
        labels = pd.Series(1, index=df.index)  # HOLD
        labels[future_return > 0.001] = 2  # BUY
        labels[future_return < -0.001] = 0  # SELL

        valid = features.dropna().index.intersection(labels.dropna().index)
        X = features.loc[valid].values
        y = labels.loc[valid].values
        return X, y

    def train(self, df: pd.DataFrame, symbol: str = "EUR_USD") -> dict:
        X, y = self.prepare_features(df)
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

        metrics = {}

        if HAS_XGB:
            xgb_model = xgb.XGBClassifier(
                n_estimators=200, max_depth=6, learning_rate=0.05,
                use_label_encoder=False, eval_metric="mlogloss",
            )
            xgb_model.fit(X_train, y_train)
            preds = xgb_model.predict(X_test)
            metrics["xgboost"] = {
                "accuracy": round(accuracy_score(y_test, preds), 4),
                "report": classification_report(y_test, preds, output_dict=True),
            }
            xgb_model.save_model(str(self.model_path / f"{symbol}_xgboost.json"))

        rf_model = RandomForestClassifier(n_estimators=200, max_depth=10, random_state=42)
        rf_model.fit(X_train, y_train)
        preds = rf_model.predict(X_test)
        metrics["random_forest"] = {
            "accuracy": round(accuracy_score(y_test, preds), 4),
        }

        with open(self.model_path / f"{symbol}_metrics.json", "w") as f:
            json.dump(metrics, f, indent=2)

        return metrics

    def ingest_feedback(self) -> int:
        feedback_path = self.model_path / "feedback.jsonl"
        if not feedback_path.exists():
            return 0
        count = sum(1 for _ in open(feedback_path))
        return count

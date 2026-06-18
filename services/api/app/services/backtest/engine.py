"""Backtesting engine with performance analytics."""

from dataclasses import dataclass
from datetime import datetime
from typing import Optional

import numpy as np
import pandas as pd

from app.services.ai.signal_engine import SignalEngine


@dataclass
class BacktestResult:
    total_trades: int
    winning_trades: int
    losing_trades: int
    win_rate: float
    profit_factor: float
    sharpe_ratio: float
    max_drawdown_pct: float
    final_balance: float
    equity_curve: list[dict]
    trade_log: list[dict]


class BacktestEngine:
    """Historical replay backtester with strategy comparison support."""

    def __init__(self, initial_balance: float = 10000.0):
        self.initial_balance = initial_balance
        self.signal_engine = SignalEngine()

    def run(
        self,
        df: pd.DataFrame,
        start_idx: int = 200,
        risk_per_trade_pct: float = 1.0,
        asset_class: str = "forex",
    ) -> BacktestResult:
        balance = self.initial_balance
        equity_curve = [{"time": str(df["time"].iloc[start_idx]), "equity": balance}]
        trade_log = []
        wins, losses = [], []
        peak_equity = balance

        for i in range(start_idx, len(df) - 1):
            window = df.iloc[i - 200 : i + 1].copy()
            signal = self.signal_engine.generate(window, asset_class=asset_class)

            if signal.direction == "HOLD" or signal.is_filtered:
                equity_curve.append({"time": str(df["time"].iloc[i]), "equity": balance})
                continue

            entry = signal.entry_price
            sl = signal.stop_loss
            tp = signal.take_profit
            risk_amount = balance * (risk_per_trade_pct / 100)
            price_risk = abs(entry - sl)
            if price_risk == 0:
                continue

            if asset_class == "stock":
                qty = max(1, risk_amount / price_risk)
            else:
                qty = risk_amount / (price_risk * 100000)
            future = df.iloc[i + 1 : min(i + 50, len(df))]

            exit_price, outcome = self._simulate_exit(signal.direction, entry, sl, tp, future)

            if asset_class == "stock":
                if signal.direction == "BUY":
                    pnl = (exit_price - entry) * qty
                else:
                    pnl = (entry - exit_price) * qty
            elif signal.direction == "BUY":
                pnl = (exit_price - entry) / 0.0001 * qty * 10
            else:
                pnl = (entry - exit_price) / 0.0001 * qty * 10

            balance += pnl
            peak_equity = max(peak_equity, balance)

            trade_log.append({
                "time": str(df["time"].iloc[i]),
                "direction": signal.direction,
                "entry": entry,
                "exit": exit_price,
                "pnl": round(pnl, 2),
                "confidence": signal.confidence,
            })

            if pnl > 0:
                wins.append(pnl)
            else:
                losses.append(abs(pnl))

            equity_curve.append({"time": str(df["time"].iloc[i]), "equity": round(balance, 2)})

        total = len(wins) + len(losses)
        win_rate = len(wins) / total if total > 0 else 0
        gross_profit = sum(wins) if wins else 0
        gross_loss = sum(losses) if losses else 1
        profit_factor = gross_profit / gross_loss if gross_loss > 0 else 0

        equities = [e["equity"] for e in equity_curve]
        returns = pd.Series(equities).pct_change().dropna()
        sharpe = (returns.mean() / returns.std() * np.sqrt(252)) if len(returns) > 1 and returns.std() > 0 else 0

        max_dd = self._max_drawdown(equities)

        return BacktestResult(
            total_trades=total,
            winning_trades=len(wins),
            losing_trades=len(losses),
            win_rate=round(win_rate, 4),
            profit_factor=round(profit_factor, 4),
            sharpe_ratio=round(float(sharpe), 4),
            max_drawdown_pct=round(max_dd, 4),
            final_balance=round(balance, 2),
            equity_curve=equity_curve,
            trade_log=trade_log,
        )

    def _simulate_exit(
        self, direction: str, entry: float, sl: float, tp: float, future: pd.DataFrame
    ) -> tuple[float, str]:
        for _, row in future.iterrows():
            if direction == "BUY":
                if row["low"] <= sl:
                    return sl, "stop_loss"
                if row["high"] >= tp:
                    return tp, "take_profit"
            else:
                if row["high"] >= sl:
                    return sl, "stop_loss"
                if row["low"] <= tp:
                    return tp, "take_profit"
        return float(future["close"].iloc[-1]), "timeout"

    def _max_drawdown(self, equities: list[float]) -> float:
        peak = equities[0]
        max_dd = 0.0
        for eq in equities:
            peak = max(peak, eq)
            dd = (peak - eq) / peak * 100
            max_dd = max(max_dd, dd)
        return max_dd

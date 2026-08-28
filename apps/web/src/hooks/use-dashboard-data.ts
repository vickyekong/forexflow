"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchDashboardStats,
  fetchEquityCurve,
  fetchSignals,
  fetchTrades,
  isAuthenticated,
  type DashboardStats,
  type EquityCurvePoint,
  type SignalItem,
  type TradeItem,
} from "@/lib/market-api";

const emptyStats: DashboardStats = {
  total_pnl: 0,
  win_rate: 0,
  open_trades: 0,
  signals_today: 0,
  daily_drawdown_pct: 0,
  portfolio_equity: 10000,
};

export function useDashboardData() {
  const [stats, setStats] = useState<DashboardStats>(emptyStats);
  const [signals, setSignals] = useState<SignalItem[]>([]);
  const [trades, setTrades] = useState<TradeItem[]>([]);
  const [equityCurve, setEquityCurve] = useState<EquityCurvePoint[]>([
    { day: "Start", equity: 10000 },
    { day: "Today", equity: 10000 },
  ]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (!isAuthenticated()) {
        setError("Sign in to load account data");
        setLoading(false);
        return;
      }

      const [nextStats, nextSignals, nextTrades, nextCurve] = await Promise.all([
        fetchDashboardStats(),
        fetchSignals(5),
        fetchTrades(),
        fetchEquityCurve(),
      ]);

      setStats(nextStats);
      setSignals(nextSignals);
      setTrades(nextTrades);
      setEquityCurve(nextCurve.length ? nextCurve : [{ day: "Start", equity: 10000 }, { day: "Today", equity: 10000 }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const openForex = trades.filter((t) => t.status === "open" && t.asset_class === "forex").length;
  const openStock = trades.filter((t) => t.status === "open" && t.asset_class === "stock").length;
  const closedWins = trades.filter((t) => t.status === "closed" && (t.pnl ?? 0) > 0).length;
  const closedLosses = trades.filter((t) => t.status === "closed" && (t.pnl ?? 0) <= 0).length;

  return {
    stats,
    signals,
    trades,
    equityCurve,
    openForex,
    openStock,
    closedWins,
    closedLosses,
    loading,
    error,
    refresh,
  };
}

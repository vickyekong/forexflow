"use client";

import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { StatCard, Button } from "@/components/ui/glass-card";
import { MarketTicker, SignalCard } from "@/components/dashboard/market-ticker";
import { EquityCurve } from "@/components/dashboard/charts";
import { useLiveMarket } from "@/hooks/use-live-market";
import { useDashboardData } from "@/hooks/use-dashboard-data";
import { LiveDataIndicator } from "@/components/notifications/notification-bell";
import { DollarSign, Target, Activity, Zap, TrendingUp, RefreshCw } from "lucide-react";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { motion } from "framer-motion";

export default function DashboardPage() {
  const { forex, stocks, error: marketError, refresh: refreshMarket, lastUpdated, connected } = useLiveMarket();
  const { stats, signals, equityCurve, openForex, openStock, loading, error, refresh } = useDashboardData();

  const pnlPositive = stats.total_pnl >= 0;
  const openLabel =
    openForex + openStock === 0
      ? "No open positions"
      : `${openForex} forex, ${openStock} stock`;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          {loading && <p className="text-xs text-muted">Loading account data…</p>}
          <div className="ml-auto flex items-center gap-3">
            <LiveDataIndicator connected={connected} lastUpdated={lastUpdated} />
            <Button variant="ghost" size="sm" onClick={() => { refresh(); refreshMarket(); }}>
              <RefreshCw className="h-3 w-3" /> Refresh
            </Button>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-2 text-sm text-red-300">
            {error}
          </div>
        )}
        {marketError && (
          <div className="flex items-center justify-between rounded-lg border border-amber-500/20 bg-amber-500/10 px-4 py-2 text-sm text-amber-300">
            <span>{marketError}</span>
            <Button variant="ghost" size="sm" onClick={refreshMarket}><RefreshCw className="h-3 w-3" /> Retry</Button>
          </div>
        )}

        <MarketTicker pairs={forex} title="Forex Markets · Live" />
        <MarketTicker pairs={stocks} title="Stock Markets · Live" />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Portfolio Equity",
              value: formatCurrency(stats.portfolio_equity),
              change: `${pnlPositive ? "+" : ""}${formatCurrency(stats.total_pnl)} total P&L`,
              positive: pnlPositive,
              icon: <DollarSign className="h-4 w-4" />,
            },
            {
              label: "Win Rate",
              value: formatPercent(stats.win_rate),
              change: "From closed trades",
              positive: stats.win_rate >= 0.5,
              icon: <Target className="h-4 w-4" />,
            },
            {
              label: "Open Trades",
              value: String(stats.open_trades),
              change: openLabel,
              positive: true,
              icon: <Activity className="h-4 w-4" />,
            },
            {
              label: "Signals Today",
              value: String(stats.signals_today),
              change: "Generated in your account",
              positive: true,
              icon: <Zap className="h-4 w-4" />,
            },
          ].map((stat, i) => (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <StatCard {...stat} />
            </motion.div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <EquityCurve data={equityCurve} />
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted">Latest AI Signals</h3>
              <TrendingUp className="h-4 w-4 text-lilac" />
            </div>
            {signals.length === 0 ? (
              <p className="text-sm text-muted">No signals yet. Generate one from the Signals page.</p>
            ) : (
              signals.map((signal) => (
                <SignalCard
                  key={signal.id}
                  signal={{
                    ...signal,
                    entry_price: signal.entry_price ?? undefined,
                    stop_loss: signal.stop_loss ?? undefined,
                    take_profit: signal.take_profit ?? undefined,
                    rationale: signal.rationale ?? undefined,
                  }}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

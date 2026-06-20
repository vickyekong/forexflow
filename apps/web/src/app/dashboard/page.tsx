"use client";

import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { StatCard } from "@/components/ui/glass-card";
import { MarketTicker, SignalCard } from "@/components/dashboard/market-ticker";
import { EquityCurve } from "@/components/dashboard/charts";
import { demoStats, demoSignals, demoEquityCurve } from "@/lib/api";
import { useLiveMarket } from "@/hooks/use-live-market";
import { LiveDataIndicator } from "@/components/notifications/notification-bell";
import { DollarSign, Target, Activity, Zap, TrendingUp, RefreshCw } from "lucide-react";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/glass-card";

export default function DashboardPage() {
  const { forex, stocks, error, refresh, lastUpdated, connected } = useLiveMarket();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-end">
          <LiveDataIndicator connected={connected} lastUpdated={lastUpdated} />
        </div>
        {error && (
          <div className="flex items-center justify-between rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-2 text-sm text-amber-300">
            <span>{error}</span>
            <Button variant="ghost" size="sm" onClick={refresh}><RefreshCw className="h-3 w-3" /> Retry</Button>
          </div>
        )}

        <MarketTicker pairs={forex} title="Forex Markets · Live" />
        <MarketTicker pairs={stocks} title="Stock Markets · Live" />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Portfolio Equity", value: formatCurrency(demoStats.portfolio_equity), change: "+28.5% all time", positive: true, icon: <DollarSign className="h-4 w-4" /> },
            { label: "Win Rate", value: formatPercent(demoStats.win_rate), change: "Forex + Stocks combined", positive: true, icon: <Target className="h-4 w-4" /> },
            { label: "Open Trades", value: String(demoStats.open_trades), change: "2 forex, 1 stock", positive: true, icon: <Activity className="h-4 w-4" /> },
            { label: "Signals Today", value: String(demoStats.signals_today), change: lastUpdated ? `Data ${lastUpdated.toLocaleTimeString()}` : "Live feed", positive: true, icon: <Zap className="h-4 w-4" /> },
          ].map((stat, i) => (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <StatCard {...stat} />
            </motion.div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <EquityCurve data={demoEquityCurve} />
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted">Latest AI Signals</h3>
              <TrendingUp className="h-4 w-4 text-lilac" />
            </div>
            {demoSignals.map((signal) => (
              <SignalCard key={signal.id} signal={signal} />
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

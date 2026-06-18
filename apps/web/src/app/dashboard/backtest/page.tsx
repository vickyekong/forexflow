"use client";

import { useState } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard, Button } from "@/components/ui/glass-card";
import { AssetClassToggle } from "@/components/ui/asset-class-toggle";
import { EquityCurve, WinRateChart } from "@/components/dashboard/charts";
import { demoEquityCurve } from "@/lib/api";
import { symbolsForAssetClass, TIMEFRAMES, type AssetClass } from "@/lib/constants";
import { Play } from "lucide-react";

const demoResults = {
  win_rate: 0.62,
  profit_factor: 1.85,
  sharpe_ratio: 1.42,
  max_drawdown_pct: 8.3,
  wins: 97,
  losses: 59,
};

export default function BacktestPage() {
  const [assetClass, setAssetClass] = useState<AssetClass>("forex");
  const symbols = symbolsForAssetClass(assetClass);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <GlassCard className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-white">Run Backtest</h2>
              <p className="text-sm text-zinc-400">Backtest strategies on forex or stock historical data</p>
            </div>
            <AssetClassToggle value={assetClass} onChange={setAssetClass} />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-4">
            <select className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white">
              {symbols.map((s) => <option key={s}>{s}</option>)}
            </select>
            <select className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white">
              {TIMEFRAMES.map((t) => <option key={t}>{t}</option>)}
            </select>
            <input type="date" className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white" />
            <Button><Play className="h-4 w-4" /> Run Backtest</Button>
          </div>
        </GlassCard>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Win Rate", value: `${(demoResults.win_rate * 100).toFixed(1)}%` },
            { label: "Profit Factor", value: demoResults.profit_factor.toFixed(2) },
            { label: "Sharpe Ratio", value: demoResults.sharpe_ratio.toFixed(2) },
            { label: "Max Drawdown", value: `${demoResults.max_drawdown_pct}%` },
          ].map((m) => (
            <GlassCard key={m.label} className="p-4 text-center">
              <p className="text-xs text-zinc-500">{m.label}</p>
              <p className="mt-1 text-2xl font-bold text-white">{m.value}</p>
            </GlassCard>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2"><EquityCurve data={demoEquityCurve} /></div>
          <WinRateChart wins={demoResults.wins} losses={demoResults.losses} />
        </div>
      </div>
    </DashboardLayout>
  );
}

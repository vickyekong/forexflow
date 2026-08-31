"use client";

import { useState } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard, Button } from "@/components/ui/glass-card";
import { AssetClassToggle } from "@/components/ui/asset-class-toggle";
import { EquityCurve, WinRateChart } from "@/components/dashboard/charts";
import { runBacktest, type BacktestResult } from "@/lib/market-api";
import { symbolsForAssetClass, TIMEFRAMES, type AssetClass } from "@/lib/constants";
import { Play } from "lucide-react";

export default function BacktestPage() {
  const [assetClass, setAssetClass] = useState<AssetClass>("forex");
  const symbols = symbolsForAssetClass(assetClass);
  const [symbol, setSymbol] = useState(symbols[0]);
  const [timeframe, setTimeframe] = useState("1h");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<BacktestResult | null>(null);

  const run = async () => {
    setRunning(true);
    setError("");
    try {
      const end = new Date();
      const start = new Date();
      start.setFullYear(end.getFullYear() - 1);
      setResult(await runBacktest({
        symbol,
        asset_class: assetClass,
        timeframe,
        start_date: start.toISOString(),
        end_date: end.toISOString(),
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Backtest failed");
    } finally {
      setRunning(false);
    }
  };

  const curve = (result?.equity_curve ?? []).map((p, i) => ({
    day: p.day || p.time || `T${i}`,
    equity: typeof p.equity === "number" ? p.equity : Number(p.equity ?? 10000),
  }));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <GlassCard className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Run Backtest</h2>
              <p className="text-sm text-muted">Uses the market engine (live keys if configured, otherwise synthetic history)</p>
            </div>
            <AssetClassToggle value={assetClass} onChange={(next) => { setAssetClass(next); setSymbol(symbolsForAssetClass(next)[0]); }} />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-4">
            <select value={symbol} onChange={(e) => setSymbol(e.target.value)} className="rounded-md border border-border bg-surface px-4 py-2.5 text-sm text-foreground">
              {symbols.map((s) => <option key={s}>{s}</option>)}
            </select>
            <select value={timeframe} onChange={(e) => setTimeframe(e.target.value)} className="rounded-md border border-border bg-surface px-4 py-2.5 text-sm text-foreground">
              {TIMEFRAMES.map((t) => <option key={t}>{t}</option>)}
            </select>
            <Button onClick={run} disabled={running}><Play className="h-4 w-4" /> {running ? "Running…" : "Run Backtest"}</Button>
          </div>
          {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
        </GlassCard>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Win Rate", value: result?.win_rate != null ? `${(result.win_rate * 100).toFixed(1)}%` : "—" },
            { label: "Profit Factor", value: result?.profit_factor?.toFixed(2) ?? "—" },
            { label: "Sharpe Ratio", value: result?.sharpe_ratio?.toFixed(2) ?? "—" },
            { label: "Max Drawdown", value: result?.max_drawdown_pct != null ? `${result.max_drawdown_pct}%` : "—" },
          ].map((m) => (
            <GlassCard key={m.label} className="p-4 text-center">
              <p className="text-xs text-muted">{m.label}</p>
              <p className="mt-1 text-2xl font-bold text-foreground">{m.value}</p>
            </GlassCard>
          ))}
        </div>

        {curve.length > 0 && (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2"><EquityCurve data={curve} /></div>
            <WinRateChart wins={Math.round((result?.win_rate ?? 0) * 100)} losses={Math.round((1 - (result?.win_rate ?? 0)) * 100)} />
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

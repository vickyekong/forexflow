"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard, Button } from "@/components/ui/glass-card";
import { AssetClassToggle } from "@/components/ui/asset-class-toggle";
import { SignalCard } from "@/components/dashboard/market-ticker";
import { executePaperTrade, fetchSignals, generateSignal, isAuthenticated, type SignalItem } from "@/lib/market-api";
import { symbolsForAssetClass, TIMEFRAMES, type AssetClass } from "@/lib/constants";
import { useNotifications } from "@/components/providers/notification-provider";
import { Zap, RefreshCw } from "lucide-react";

export default function SignalsPage() {
  const [assetClass, setAssetClass] = useState<AssetClass>("forex");
  const [symbol, setSymbol] = useState("EUR/USD");
  const [timeframe, setTimeframe] = useState("1h");
  const [generating, setGenerating] = useState(false);
  const [executing, setExecuting] = useState<string | null>(null);
  const [signals, setSignals] = useState<SignalItem[]>([]);
  const [error, setError] = useState("");
  const { refresh: refreshNotifications } = useNotifications();

  useEffect(() => {
    (async () => {
      try {
        if (!isAuthenticated()) return;
        setSignals(await fetchSignals(20));
      } catch {
        /* keep empty list */
      }
    })();
  }, []);

  const symbols = symbolsForAssetClass(assetClass);
  const filteredSignals = signals.filter((s) => s.asset_class === assetClass);

  const handleAssetChange = (next: AssetClass) => {
    setAssetClass(next);
    setSymbol(symbolsForAssetClass(next)[0]);
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setError("");
    try {
      if (!isAuthenticated()) {
        setError("Sign in to generate signals");
        return;
      }
      const result = await generateSignal({ symbol, asset_class: assetClass, timeframe });
      setSignals((prev) => [result, ...prev]);
      await refreshNotifications();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Signal generation failed");
    } finally {
      setGenerating(false);
    }
  };

  const handlePaper = async (id: string) => {
    setExecuting(id);
    setError("");
    try {
      await executePaperTrade(id);
      await refreshNotifications();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Paper trade blocked");
    } finally {
      setExecuting(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <GlassCard className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Generate AI Signal</h2>
              <p className="mt-1 text-sm text-muted">Then execute a paper trade. Risk limits are enforced on every fill.</p>
            </div>
            <AssetClassToggle value={assetClass} onChange={handleAssetChange} />
          </div>
          <div className="mt-4 flex flex-wrap items-end gap-4">
            <div>
              <label className="text-xs text-muted">{assetClass === "stock" ? "Symbol" : "Pair"}</label>
              <select
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                className="mt-1 block w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm text-foreground"
              >
                {symbols.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted">Timeframe</label>
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value)}
                className="mt-1 block w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm text-foreground"
              >
                {TIMEFRAMES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <Button onClick={handleGenerate} disabled={generating}>
              {generating ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
              {generating ? "Analyzing..." : "Generate Signal"}
            </Button>
          </div>
          {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
        </GlassCard>

        <div>
          <h3 className="mb-4 text-sm font-medium text-muted">
            {assetClass === "stock" ? "Stock" : "Forex"} Signal History
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            {filteredSignals.length === 0 ? (
              <p className="text-sm text-muted">No signals yet for this asset class.</p>
            ) : (
              filteredSignals.map((s) => (
                <div key={s.id} className="space-y-2">
                  <SignalCard
                    signal={{
                      ...s,
                      entry_price: s.entry_price ?? undefined,
                      stop_loss: s.stop_loss ?? undefined,
                      take_profit: s.take_profit ?? undefined,
                      rationale: s.rationale ?? undefined,
                    }}
                  />
                  {s.direction !== "HOLD" && (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="w-full"
                      disabled={executing === s.id}
                      onClick={() => handlePaper(s.id)}
                    >
                      {executing === s.id ? "Sizing…" : "Execute paper trade"}
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

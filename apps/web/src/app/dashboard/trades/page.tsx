"use client";

import { useCallback, useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard, Badge, Button } from "@/components/ui/glass-card";
import { quantityLabel, type AssetClass } from "@/lib/constants";
import { closeTrade, fetchTrades, isAuthenticated, type TradeItem } from "@/lib/market-api";
import { RefreshCw } from "lucide-react";

export default function TradesPage() {
  const [filter, setFilter] = useState<"all" | AssetClass>("all");
  const [trades, setTrades] = useState<TradeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (!isAuthenticated()) {
        setError("Sign in to load trades");
        return;
      }
      const data = await fetchTrades(filter === "all" ? undefined : filter);
      setTrades(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load trades");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <DashboardLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Trade History</h2>
            {loading && <p className="text-xs text-muted">Loading…</p>}
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={load}><RefreshCw className="h-3 w-3" /></Button>
            {(["all", "forex", "stock"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-lg px-3 py-1.5 text-xs capitalize ${
                  filter === f ? "btn-gradient text-white" : "bg-surface text-muted"
                }`}
              >
                {f === "all" ? "All Assets" : f}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-2 text-sm text-red-300">{error}</div>
        )}

        <GlassCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted">
                  <th className="px-6 py-4">Symbol</th>
                  <th className="px-6 py-4">Asset</th>
                  <th className="px-6 py-4">Direction</th>
                  <th className="px-6 py-4">Mode</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Entry</th>
                  <th className="px-6 py-4">SL / TP</th>
                  <th className="px-6 py-4">Size</th>
                  <th className="px-6 py-4">PnL</th>
                  <th className="px-6 py-4" />
                </tr>
              </thead>
              <tbody>
                {!loading && trades.length === 0 && (
                  <tr>
                    <td colSpan={10} className="px-6 py-10 text-center text-muted">
                      No trades yet. Execute a signal from the Signals page.
                    </td>
                  </tr>
                )}
                {trades.map((t) => {
                  const pnl = t.pnl ?? 0;
                  return (
                    <tr key={t.id} className="border-b border-border hover:bg-surface">
                      <td className="px-6 py-4 font-medium text-foreground">{t.symbol}</td>
                      <td className="px-6 py-4"><Badge variant="default">{t.asset_class === "stock" ? "Stock" : "Forex"}</Badge></td>
                      <td className="px-6 py-4"><Badge variant={t.direction === "BUY" ? "buy" : "sell"}>{t.direction}</Badge></td>
                      <td className="px-6 py-4 capitalize text-muted">{t.mode}</td>
                      <td className="px-6 py-4"><Badge variant={t.status === "open" ? "default" : "hold"}>{t.status}</Badge></td>
                      <td className="px-6 py-4 font-mono text-foreground">{t.entry_price ?? "—"}</td>
                      <td className="px-6 py-4 font-mono text-xs text-muted">{t.stop_loss ?? "—"} / {t.take_profit ?? "—"}</td>
                      <td className="px-6 py-4 text-muted">{t.lot_size} {quantityLabel(t.asset_class).toLowerCase()}</td>
                      <td className={`px-6 py-4 font-medium ${pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                        {t.status === "closed" ? `${pnl >= 0 ? "+" : ""}${pnl.toFixed(2)}` : "—"}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {t.status === "open" && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={async () => {
                              try {
                                await closeTrade(t.id);
                                await load();
                              } catch (e) {
                                setError(e instanceof Error ? e.message : "Close failed");
                              }
                            }}
                          >
                            Close
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </div>
    </DashboardLayout>
  );
}

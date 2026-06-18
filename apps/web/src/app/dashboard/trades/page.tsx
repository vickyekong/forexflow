"use client";

import { useState } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard, Badge } from "@/components/ui/glass-card";
import { quantityLabel, type AssetClass } from "@/lib/constants";

const demoTrades = [
  { symbol: "EUR/USD", asset_class: "forex" as const, direction: "BUY", mode: "paper", status: "open", entry: 1.0845, sl: 1.0820, tp: 1.0890, qty: 0.1, pnl: 45.2 },
  { symbol: "GBP/USD", asset_class: "forex" as const, direction: "SELL", mode: "paper", status: "open", entry: 1.2650, sl: 1.2680, tp: 1.2590, qty: 0.05, pnl: -12.5 },
  { symbol: "NVDA", asset_class: "stock" as const, direction: "BUY", mode: "paper", status: "open", entry: 875.20, sl: 862.50, tp: 898.00, qty: 5, pnl: 128.0 },
  { symbol: "AAPL", asset_class: "stock" as const, direction: "BUY", mode: "demo", status: "closed", entry: 188.50, sl: 185.00, tp: 195.00, qty: 10, pnl: 142.0 },
  { symbol: "USD/JPY", asset_class: "forex" as const, direction: "BUY", mode: "demo", status: "closed", entry: 149.20, sl: 148.90, tp: 149.80, qty: 0.1, pnl: 78.0 },
];

export default function TradesPage() {
  const [filter, setFilter] = useState<"all" | AssetClass>("all");
  const trades = filter === "all" ? demoTrades : demoTrades.filter((t) => t.asset_class === filter);

  return (
    <DashboardLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Trade History</h2>
          <div className="flex gap-2">
          {(["all", "forex", "stock"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-lg px-3 py-1.5 text-xs capitalize ${
                filter === f ? "bg-indigo-600 text-white" : "bg-white/5 text-zinc-400"
              }`}
            >
              {f === "all" ? "All Assets" : f}
            </button>
          ))}
          </div>
        </div>
        <GlassCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5 text-left text-xs text-zinc-500">
                  <th className="px-6 py-4">Symbol</th>
                  <th className="px-6 py-4">Asset</th>
                  <th className="px-6 py-4">Direction</th>
                  <th className="px-6 py-4">Mode</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Entry</th>
                  <th className="px-6 py-4">SL / TP</th>
                  <th className="px-6 py-4">Size</th>
                  <th className="px-6 py-4">PnL</th>
                </tr>
              </thead>
              <tbody>
                {trades.map((t, i) => (
                  <tr key={i} className="border-b border-white/5 hover:bg-white/[0.02]">
                    <td className="px-6 py-4 font-medium text-white">{t.symbol}</td>
                    <td className="px-6 py-4"><Badge variant="default">{t.asset_class === "stock" ? "Stock" : "Forex"}</Badge></td>
                    <td className="px-6 py-4"><Badge variant={t.direction === "BUY" ? "buy" : "sell"}>{t.direction}</Badge></td>
                    <td className="px-6 py-4 text-zinc-400 capitalize">{t.mode}</td>
                    <td className="px-6 py-4"><Badge variant={t.status === "open" ? "default" : "hold"}>{t.status}</Badge></td>
                    <td className="px-6 py-4 font-mono text-zinc-300">{t.entry}</td>
                    <td className="px-6 py-4 font-mono text-xs text-zinc-400">{t.sl} / {t.tp}</td>
                    <td className="px-6 py-4 text-zinc-400">{t.qty} {quantityLabel(t.asset_class).toLowerCase()}</td>
                    <td className={`px-6 py-4 font-medium ${t.pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                      {t.pnl >= 0 ? "+" : ""}{t.pnl.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </div>
    </DashboardLayout>
  );
}

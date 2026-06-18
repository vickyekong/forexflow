"use client";

import { GlassCard } from "@/components/ui/glass-card";
import { Badge } from "@/components/ui/glass-card";
import { formatPrice, getDirectionBg } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

interface MarketPair {
  symbol: string;
  asset_class?: "forex" | "stock";
  bid: number;
  ask: number;
  spread: number;
  change_pct: number;
  trend: string;
}

export function MarketTicker({ pairs, title }: { pairs: MarketPair[]; title?: string }) {
  return (
    <GlassCard className="overflow-hidden">
      {title && (
        <div className="border-b border-white/5 px-4 py-2">
          <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-500">{title}</h3>
        </div>
      )}
      <div className="flex gap-0 overflow-x-auto">
        {pairs.map((pair) => (
          <div
            key={pair.symbol}
            className="flex min-w-[180px] flex-col border-r border-white/5 px-4 py-3 last:border-r-0"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">{pair.symbol}</span>
              {pair.trend === "bullish" ? (
                <TrendingUp className="h-3 w-3 text-emerald-400" />
              ) : pair.trend === "bearish" ? (
                <TrendingDown className="h-3 w-3 text-red-400" />
              ) : (
                <Minus className="h-3 w-3 text-zinc-500" />
              )}
            </div>
            <span className="mt-1 font-mono text-sm text-zinc-200">
              {formatPrice(pair.bid, pair.symbol)}
            </span>
            <span className={cn("text-xs font-medium", pair.change_pct >= 0 ? "text-emerald-400" : "text-red-400")}>
              {pair.change_pct >= 0 ? "+" : ""}{pair.change_pct.toFixed(2)}%
            </span>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

export function SignalCard({ signal }: { signal: {
  symbol: string;
  asset_class?: "forex" | "stock";
  direction: string;
  confidence: number;
  entry_price?: number;
  stop_loss?: number;
  take_profit?: number;
  timeframe: string;
  rationale?: string;
  created_at: string;
}}) {
  const variant = signal.direction.toLowerCase() as "buy" | "sell" | "hold";
  const assetClass = signal.asset_class || (signal.symbol.includes("/") ? "forex" : "stock");
  return (
    <GlassCard className="p-4" hover>
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white">{signal.symbol}</span>
            <Badge variant="default">{assetClass === "stock" ? "Stock" : "Forex"}</Badge>
            <Badge variant={variant}>{signal.direction}</Badge>
            <span className="text-xs text-zinc-500">{signal.timeframe}</span>
          </div>
          <p className="mt-2 text-xs text-zinc-400 line-clamp-2">{signal.rationale}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold text-indigo-400">{(signal.confidence * 100).toFixed(0)}%</p>
          <p className="text-[10px] text-zinc-500">confidence</p>
        </div>
      </div>
      {signal.entry_price && (
        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/5 pt-3">
          <div>
            <p className="text-[10px] text-zinc-500">Entry</p>
            <p className="font-mono text-xs text-white">{signal.entry_price}</p>
          </div>
          <div>
            <p className="text-[10px] text-zinc-500">SL</p>
            <p className="font-mono text-xs text-red-400">{signal.stop_loss}</p>
          </div>
          <div>
            <p className="text-[10px] text-zinc-500">TP</p>
            <p className="font-mono text-xs text-emerald-400">{signal.take_profit}</p>
          </div>
        </div>
      )}
    </GlassCard>
  );
}

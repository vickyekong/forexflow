"use client";

import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard, Button } from "@/components/ui/glass-card";

export default function RiskPage() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <GlassCard className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">Risk Monitor</h2>
              <p className="text-sm text-zinc-400">Real-time risk exposure and safety controls</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs text-emerald-400">System Normal</span>
            </div>
          </div>
        </GlassCard>

        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { label: "Daily Drawdown", current: "1.2%", limit: "5.0%", pct: 24 },
            { label: "Risk Per Trade", current: "0.8%", limit: "1.0%", pct: 80 },
            { label: "Open Trades", current: "3", limit: "5", pct: 60 },
            { label: "Spread Protection", current: "1.5 pips", limit: "3.0 pips", pct: 50 },
          ].map((item) => (
            <GlassCard key={item.label} className="p-5">
              <div className="flex justify-between">
                <span className="text-sm text-zinc-400">{item.label}</span>
                <span className="text-xs text-zinc-500">Limit: {item.limit}</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-white">{item.current}</p>
              <div className="mt-3 h-2 rounded-full bg-white/5">
                <div
                  className={`h-full rounded-full ${item.pct > 75 ? "bg-red-500" : item.pct > 50 ? "bg-amber-500" : "bg-emerald-500"}`}
                  style={{ width: `${item.pct}%` }}
                />
              </div>
            </GlassCard>
          ))}
        </div>

        <GlassCard className="p-6">
          <h3 className="font-medium text-white">Risk Settings</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {[
              { label: "Max Daily Drawdown %", value: "5.0" },
              { label: "Max Risk Per Trade %", value: "1.0" },
              { label: "Max Open Trades", value: "5" },
              { label: "Max Spread (pips)", value: "3.0" },
            ].map((s) => (
              <div key={s.label}>
                <label className="text-xs text-zinc-500">{s.label}</label>
                <input
                  defaultValue={s.value}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white"
                />
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-center justify-between rounded-xl border border-red-500/20 bg-red-500/5 p-4">
            <div>
              <p className="text-sm font-medium text-red-400">Emergency Shutdown</p>
              <p className="text-xs text-zinc-500">Immediately halt all automated trading</p>
            </div>
            <Button variant="danger" size="sm">Activate</Button>
          </div>
        </GlassCard>
      </div>
    </DashboardLayout>
  );
}

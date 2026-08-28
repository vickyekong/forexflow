"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard, Button } from "@/components/ui/glass-card";
import { fetchRisk, updateRisk, type RiskProfile } from "@/lib/market-api";

export default function RiskPage() {
  const [profile, setProfile] = useState<RiskProfile | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setProfile(await fetchRisk());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load risk profile");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const save = async () => {
    if (!profile) return;
    setSaving(true);
    setError("");
    try {
      setProfile(await updateRisk({
        max_daily_drawdown_pct: profile.max_daily_drawdown_pct,
        max_risk_per_trade_pct: profile.max_risk_per_trade_pct,
        max_open_trades: profile.max_open_trades,
        max_spread_pips: profile.max_spread_pips,
        emergency_shutdown: profile.emergency_shutdown,
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const halted = !!profile?.emergency_shutdown;
  const drawdownPct = profile
    ? Math.min(100, (profile.daily_drawdown_pct / profile.max_daily_drawdown_pct) * 100)
    : 0;
  const openPct = profile ? Math.min(100, (profile.open_trades / profile.max_open_trades) * 100) : 0;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <GlassCard className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Risk Monitor</h2>
              <p className="text-sm text-muted">Enforced on every paper fill</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${halted ? "bg-red-400" : "bg-emerald-400 animate-pulse"}`} />
              <span className={`text-xs ${halted ? "text-red-400" : "text-emerald-400"}`}>
                {halted ? "Emergency halt" : "System Normal"}
              </span>
            </div>
          </div>
        </GlassCard>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { label: "Daily Drawdown", current: `${profile?.daily_drawdown_pct ?? 0}%`, limit: `${profile?.max_daily_drawdown_pct ?? 5}%`, pct: drawdownPct },
            { label: "Risk Per Trade", current: `${profile?.max_risk_per_trade_pct ?? 1}%`, limit: `${profile?.max_risk_per_trade_pct ?? 1}%`, pct: 100 },
            { label: "Open Trades", current: String(profile?.open_trades ?? 0), limit: String(profile?.max_open_trades ?? 5), pct: openPct },
            { label: "Spread Protection", current: `${profile?.max_spread_pips ?? 3} pips`, limit: `${profile?.max_spread_pips ?? 3} pips`, pct: 40 },
          ].map((item) => (
            <GlassCard key={item.label} className="p-5">
              <div className="flex justify-between">
                <span className="text-sm text-muted">{item.label}</span>
                <span className="text-xs text-muted">Limit: {item.limit}</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-foreground">{item.current}</p>
              <div className="mt-3 h-2 rounded-full bg-surface">
                <div
                  className={`h-full rounded-full ${item.pct > 75 ? "bg-red-500" : item.pct > 50 ? "bg-amber-500" : "bg-emerald-500"}`}
                  style={{ width: `${item.pct}%` }}
                />
              </div>
            </GlassCard>
          ))}
        </div>

        {profile && (
          <GlassCard className="p-6">
            <h3 className="font-medium text-foreground">Risk Settings</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {([
                ["max_daily_drawdown_pct", "Max Daily Drawdown %"],
                ["max_risk_per_trade_pct", "Max Risk Per Trade %"],
                ["max_open_trades", "Max Open Trades"],
                ["max_spread_pips", "Max Spread (pips)"],
              ] as const).map(([key, label]) => (
                <div key={key}>
                  <label className="text-xs text-muted">{label}</label>
                  <input
                    type="number"
                    value={profile[key]}
                    onChange={(e) => setProfile({ ...profile, [key]: Number(e.target.value) })}
                    className="mt-1 w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm text-foreground"
                  />
                </div>
              ))}
            </div>
            <div className="mt-6 flex items-center justify-between rounded-xl border border-red-500/20 bg-red-500/5 p-4">
              <div>
                <p className="text-sm font-medium text-red-400">Emergency Shutdown</p>
                <p className="text-xs text-muted">Immediately halt all automated trading</p>
              </div>
              <Button
                variant="danger"
                size="sm"
                onClick={async () => {
                  const next = await updateRisk({ emergency_shutdown: !profile.emergency_shutdown });
                  setProfile(next);
                }}
              >
                {halted ? "Release" : "Activate"}
              </Button>
            </div>
            <Button className="mt-4" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save limits"}</Button>
          </GlassCard>
        )}
      </div>
    </DashboardLayout>
  );
}

"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard, Badge } from "@/components/ui/glass-card";
import { fetchStrategies, subscribeStrategy, type MarketStrategy } from "@/lib/market-api";

export default function MarketplacePage() {
  const [strategies, setStrategies] = useState<MarketStrategy[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchStrategies().then(setStrategies).catch((e) => setMessage(e.message));
  }, []);

  return (
    <DashboardLayout>
      {message && <p className="mb-4 text-sm text-lilac">{message}</p>}
      {strategies.length === 0 && !message && (
        <p className="text-sm text-muted">No marketplace strategies yet.</p>
      )}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {strategies.map((s) => (
          <GlassCard key={s.id} className="p-5" hover>
            <h3 className="font-semibold text-foreground">{s.name}</h3>
            <p className="text-xs text-muted">by {s.author}</p>
            <p className="mt-2 text-sm text-muted">{s.description}</p>
            <div className="mt-3 flex items-center gap-3 text-xs text-muted">
              <span>★ {s.rating}</span>
              <span>{s.subscribers} subs</span>
              <span>{Math.round((s.win_rate ?? 0) * 100)}% win</span>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-lg font-bold text-foreground">${s.price}/mo</span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const updated = await subscribeStrategy(s.id);
                    setStrategies((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
                    setMessage(`Subscribed to ${updated.name}`);
                  } catch (e) {
                    setMessage(e instanceof Error ? e.message : "Subscribe failed");
                  }
                }}
              >
                <Badge variant="buy">Subscribe</Badge>
              </button>
            </div>
          </GlassCard>
        ))}
      </div>
    </DashboardLayout>
  );
}

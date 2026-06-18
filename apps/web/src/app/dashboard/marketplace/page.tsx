"use client";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard, Badge } from "@/components/ui/glass-card";

const strategies = [
  { name: "Trend Rider Pro", author: "Alex M.", rating: 4.8, subscribers: 342, price: 29, winRate: 68 },
  { name: "Scalp Master", author: "Sarah K.", rating: 4.5, subscribers: 189, price: 19, winRate: 72 },
  { name: "Swing Force", author: "James L.", rating: 4.9, subscribers: 567, price: 49, winRate: 65 },
];

export default function MarketplacePage() {
  return (
    <DashboardLayout>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {strategies.map((s) => (
          <GlassCard key={s.name} className="p-5" hover>
            <h3 className="font-semibold text-white">{s.name}</h3>
            <p className="text-xs text-zinc-500">by {s.author}</p>
            <div className="mt-3 flex items-center gap-3 text-xs text-zinc-400">
              <span>★ {s.rating}</span>
              <span>{s.subscribers} subs</span>
              <span>{s.winRate}% win</span>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-lg font-bold text-white">${s.price}/mo</span>
              <Badge variant="buy">Subscribe</Badge>
            </div>
          </GlassCard>
        ))}
      </div>
    </DashboardLayout>
  );
}

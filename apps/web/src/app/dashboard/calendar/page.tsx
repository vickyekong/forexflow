"use client";

import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard } from "@/components/ui/glass-card";

const events = [
  { time: "08:30", currency: "USD", event: "Non-Farm Payrolls", impact: "high", forecast: "180K", previous: "175K" },
  { time: "10:00", currency: "EUR", event: "ECB Interest Rate Decision", impact: "high", forecast: "4.25%", previous: "4.50%" },
  { time: "13:30", currency: "GBP", event: "GDP (QoQ)", impact: "medium", forecast: "0.2%", previous: "0.1%" },
  { time: "15:00", currency: "USD", event: "ISM Manufacturing PMI", impact: "medium", forecast: "49.5", previous: "48.7" },
];

export default function CalendarPage() {
  return (
    <DashboardLayout>
      <GlassCard className="overflow-hidden">
        <div className="border-b border-white/5 px-6 py-4">
          <h2 className="font-semibold text-white">Economic Calendar</h2>
          <p className="text-xs text-zinc-500">High-impact events that may affect trading decisions</p>
        </div>
        <div className="divide-y divide-white/5">
          {events.map((e, i) => (
            <div key={i} className="flex items-center gap-6 px-6 py-4 hover:bg-white/[0.02]">
              <span className="w-12 font-mono text-sm text-zinc-400">{e.time}</span>
              <span className="w-10 rounded bg-white/5 px-2 py-0.5 text-center text-xs font-medium text-white">{e.currency}</span>
              <span className="flex-1 text-sm text-white">{e.event}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                e.impact === "high" ? "bg-red-500/10 text-red-400" : "bg-amber-500/10 text-amber-400"
              }`}>{e.impact}</span>
              <span className="w-16 text-right text-xs text-zinc-500">F: {e.forecast}</span>
              <span className="w-16 text-right text-xs text-zinc-500">P: {e.previous}</span>
            </div>
          ))}
        </div>
      </GlassCard>
    </DashboardLayout>
  );
}

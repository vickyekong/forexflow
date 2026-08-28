"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard } from "@/components/ui/glass-card";
import { fetchCalendar, type CalendarEvent } from "@/lib/market-api";

export default function CalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchCalendar().then(setEvents).catch((e) => setError(e.message));
  }, []);

  return (
    <DashboardLayout>
      <GlassCard className="overflow-hidden">
        <div className="border-b border-border px-6 py-4">
          <h2 className="font-semibold text-foreground">Economic Calendar</h2>
          <p className="text-xs text-muted">High-impact events that may affect trading decisions</p>
        </div>
        {error && <p className="px-6 py-3 text-sm text-red-400">{error}</p>}
        <div className="divide-y divide-border">
          {events.length === 0 && !error && (
            <p className="px-6 py-8 text-sm text-muted">No events loaded yet.</p>
          )}
          {events.map((e) => (
            <div key={e.id} className="flex items-center gap-6 px-6 py-4 hover:bg-surface">
              <span className="w-16 font-mono text-sm text-muted">
                {new Date(e.event_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
              <span className="w-10 rounded bg-surface px-2 py-0.5 text-center text-xs font-medium text-foreground">{e.currency}</span>
              <span className="flex-1 text-sm text-foreground">{e.event_name}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                e.impact === "high" ? "bg-red-500/10 text-red-400" : "bg-amber-500/10 text-amber-400"
              }`}>{e.impact}</span>
              <span className="w-16 text-right text-xs text-muted">F: {e.forecast}</span>
              <span className="w-16 text-right text-xs text-muted">P: {e.previous}</span>
            </div>
          ))}
        </div>
      </GlassCard>
    </DashboardLayout>
  );
}

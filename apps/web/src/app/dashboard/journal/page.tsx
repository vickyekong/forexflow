"use client";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard } from "@/components/ui/glass-card";

export default function JournalPage() {
  return (
    <DashboardLayout>
      <GlassCard className="p-6">
        <h2 className="text-lg font-semibold text-white">Trade Journal</h2>
        <p className="mt-2 text-sm text-zinc-400">Document your trades with notes, mood tracking, and screenshots.</p>
        <div className="mt-6 rounded-xl border border-dashed border-white/10 p-12 text-center text-zinc-500">
          No journal entries yet. Close a trade to start journaling.
        </div>
      </GlassCard>
    </DashboardLayout>
  );
}

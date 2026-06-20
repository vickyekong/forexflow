"use client";

import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { EquityCurve, WinRateChart } from "@/components/dashboard/charts";
import { useDashboardData } from "@/hooks/use-dashboard-data";

export default function AnalyticsPage() {
  const { equityCurve, closedWins, closedLosses, loading, error } = useDashboardData();

  return (
    <DashboardLayout>
      <div className="space-y-4">
        {loading && <p className="text-xs text-muted">Loading analytics…</p>}
        {error && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-2 text-sm text-red-300">{error}</div>
        )}
        <div className="grid gap-6 lg:grid-cols-2">
          <EquityCurve data={equityCurve} />
          <WinRateChart wins={closedWins} losses={closedLosses} />
        </div>
      </div>
    </DashboardLayout>
  );
}

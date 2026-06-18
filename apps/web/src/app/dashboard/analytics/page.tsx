"use client";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard } from "@/components/ui/glass-card";
import { EquityCurve, WinRateChart } from "@/components/dashboard/charts";
import { demoEquityCurve } from "@/lib/api";

export default function AnalyticsPage() {
  return (
    <DashboardLayout>
      <div className="grid gap-6 lg:grid-cols-2">
        <EquityCurve data={demoEquityCurve} />
        <WinRateChart wins={97} losses={59} />
      </div>
    </DashboardLayout>
  );
}

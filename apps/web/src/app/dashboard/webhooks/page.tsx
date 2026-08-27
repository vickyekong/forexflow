"use client";

import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { WebhooksPlatformView } from "@/components/velocity";

export default function WebhooksPage() {
  return (
    <DashboardLayout>
      <div className="space-y-2">
        <h1 className="text-lg font-semibold tracking-tight text-foreground">Webhooks</h1>
        <p className="text-sm text-muted">
          Ingest TradingView alerts and fan platform events to your own destinations.
        </p>
      </div>
      <div className="mt-6">
        <WebhooksPlatformView />
      </div>
    </DashboardLayout>
  );
}

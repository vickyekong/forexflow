"use client";

import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { VaultPlatformView } from "@/components/velocity";

export default function VaultPage() {
  return (
    <DashboardLayout>
      <div className="space-y-2">
        <h1 className="text-lg font-semibold tracking-tight text-foreground">Vault</h1>
        <p className="text-sm text-muted">
          API keys and broker credentials. Secrets are hashed or encrypted at rest and never listed in full.
        </p>
      </div>
      <div className="mt-6">
        <VaultPlatformView />
      </div>
    </DashboardLayout>
  );
}

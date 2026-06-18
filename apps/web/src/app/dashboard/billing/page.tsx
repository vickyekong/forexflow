"use client";

import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard, Button } from "@/components/ui/glass-card";
import { CheckCircle2 } from "lucide-react";

const plans = [
  { id: "starter", name: "Starter", price: 29, features: ["5 pairs", "Hourly signals", "Paper trading"] },
  { id: "pro", name: "Pro", price: 79, features: ["All pairs", "Real-time signals", "Auto-trading", "Backtesting"], current: true },
  { id: "enterprise", name: "Enterprise", price: 199, features: ["Multi-account", "Copy trading", "API access", "Priority support"] },
];

export default function BillingPage() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <GlassCard className="p-6">
          <h2 className="text-lg font-semibold text-white">Current Plan</h2>
          <p className="mt-1 text-sm text-zinc-400">Pro Plan — $79/month · Renews Jun 17, 2026</p>
        </GlassCard>
        <div className="grid gap-6 md:grid-cols-3">
          {plans.map((plan) => (
            <GlassCard key={plan.id} className={`p-6 ${plan.current ? "border-indigo-500/50" : ""}`}>
              <h3 className="text-lg font-bold text-white">{plan.name}</h3>
              <p className="mt-1"><span className="text-3xl font-bold text-white">${plan.price}</span><span className="text-zinc-500">/mo</span></p>
              <ul className="mt-4 space-y-2">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-zinc-300">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> {f}
                  </li>
                ))}
              </ul>
              <Button variant={plan.current ? "secondary" : "primary"} className="mt-6 w-full" disabled={plan.current}>
                {plan.current ? "Current Plan" : "Upgrade"}
              </Button>
            </GlassCard>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}

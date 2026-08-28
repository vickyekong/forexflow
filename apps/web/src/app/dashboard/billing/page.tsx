"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard, Button } from "@/components/ui/glass-card";
import { CheckCircle2 } from "lucide-react";
import { fetchSubscription, startCheckout, type SubscriptionInfo } from "@/lib/market-api";

const plans = [
  { id: "starter", name: "Starter", price: 29, features: ["5 pairs", "Hourly signals", "Paper trading"] },
  { id: "pro", name: "Pro", price: 79, features: ["All pairs", "Real-time signals", "Auto-trading", "Backtesting"] },
  { id: "enterprise", name: "Enterprise", price: 199, features: ["Multi-account", "Copy trading", "API access", "Priority support"] },
];

export default function BillingPage() {
  const [sub, setSub] = useState<SubscriptionInfo | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchSubscription().then(setSub).catch((e) => setMessage(e.message));
  }, []);

  const upgrade = async (tier: string) => {
    setMessage("");
    try {
      const result = await startCheckout(tier);
      if (result.checkout_url) {
        window.location.href = result.checkout_url;
        return;
      }
      setSub(await fetchSubscription());
      setMessage(`Plan updated to ${result.tier ?? tier}`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Checkout failed");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <GlassCard className="p-6">
          <h2 className="text-lg font-semibold text-foreground">Current Plan</h2>
          <p className="mt-1 text-sm text-muted">
            {(sub?.tier ?? "free").toUpperCase()} — {sub?.status ?? "trialing"}
            {sub?.billing_configured ? " · Stripe checkout enabled" : " · Local plan change until Stripe keys are set"}
          </p>
          {message && <p className="mt-2 text-sm text-lilac">{message}</p>}
        </GlassCard>
        <div className="grid gap-6 md:grid-cols-3">
          {plans.map((plan) => {
            const current = sub?.tier === plan.id;
            return (
              <GlassCard key={plan.id} className={`p-6 ${current ? "border-purple/50" : ""}`}>
                <h3 className="text-lg font-bold text-foreground">{plan.name}</h3>
                <p className="mt-1"><span className="text-3xl font-bold text-foreground">${plan.price}</span><span className="text-muted">/mo</span></p>
                <ul className="mt-4 space-y-2">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-muted">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> {f}
                    </li>
                  ))}
                </ul>
                <Button variant={current ? "secondary" : "primary"} className="mt-6 w-full" disabled={current} onClick={() => upgrade(plan.id)}>
                  {current ? "Current Plan" : "Upgrade"}
                </Button>
              </GlassCard>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
}

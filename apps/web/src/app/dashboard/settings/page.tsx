"use client";

import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard, Button } from "@/components/ui/glass-card";
import {
  fetchNotificationPreferences,
  sendTestNotification,
  updateNotificationPreferences,
  demoLogin,
  isAuthenticated,
  type NotificationPreferences,
} from "@/lib/market-api";

export default function SettingsPage() {
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [telegramId, setTelegramId] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (isAuthenticated()) {
      fetchNotificationPreferences()
        .then((p) => {
          setPrefs(p);
          setTelegramId(p.telegram_chat_id || "");
        })
        .catch(() => setMessage("Connect with demo login to manage notifications"));
    }
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setMessage("");
    try {
      if (!isAuthenticated()) {
        await demoLogin();
      }
      const base = prefs ?? {
        channels: ["web"],
        email_enabled: true,
        signal_alerts: true,
        trade_alerts: true,
        risk_alerts: true,
        market_commentary: false,
      };
      const channels = ["web"];
      if (base.email_enabled) channels.push("email");
      if (telegramId) channels.push("telegram");

      const updated = await updateNotificationPreferences({
        channels,
        telegram_chat_id: telegramId || null,
        email_enabled: base.email_enabled,
        signal_alerts: base.signal_alerts,
        trade_alerts: base.trade_alerts,
        risk_alerts: base.risk_alerts,
        market_commentary: base.market_commentary,
      });
      setPrefs(updated);
      setMessage("Preferences saved");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setMessage("");
    try {
      if (!isAuthenticated()) {
        await demoLogin();
      }
      await handleSave();
      const result = await sendTestNotification();
      setMessage(`Test sent: ${JSON.stringify(result)}`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Test failed");
    }
  };

  const toggle = (key: keyof NotificationPreferences) => {
    if (!prefs) return;
    setPrefs({ ...prefs, [key]: !prefs[key] });
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <GlassCard className="p-6">
          <h2 className="font-semibold text-white">Notification Channels</h2>
          <p className="mt-1 text-sm text-zinc-400">Configure how you receive signal and trade alerts</p>

          <div className="mt-4 space-y-4">
            <div>
              <label className="text-xs text-zinc-500">Telegram Chat ID</label>
              <input
                value={telegramId}
                onChange={(e) => setTelegramId(e.target.value)}
                placeholder="e.g. 123456789"
                className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white"
              />
              <p className="mt-1 text-[10px] text-zinc-600">Message @userinfobot on Telegram to get your chat ID</p>
            </div>

            {[
              { key: "signal_alerts" as const, label: "Signal alerts" },
              { key: "trade_alerts" as const, label: "Trade notifications" },
              { key: "risk_alerts" as const, label: "Risk warnings" },
              { key: "email_enabled" as const, label: "Email delivery" },
              { key: "market_commentary" as const, label: "Market commentary" },
            ].map(({ key, label }) => (
              <label key={key} className="flex items-center justify-between text-sm text-zinc-300">
                {label}
                <input
                  type="checkbox"
                  checked={prefs?.[key] ?? true}
                  onChange={() => toggle(key)}
                  className="accent-indigo-500"
                />
              </label>
            ))}
          </div>

          {message && <p className="mt-4 text-sm text-indigo-300">{message}</p>}

          <div className="mt-6 flex gap-3">
            <Button className="flex-1" onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : "Save Preferences"}
            </Button>
            <Button variant="secondary" onClick={handleTest}>Send Test</Button>
          </div>
        </GlassCard>
      </div>
    </DashboardLayout>
  );
}

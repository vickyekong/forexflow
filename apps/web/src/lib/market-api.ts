import { api, getToken, setToken } from "./api";
import { API_URL } from "./constants";

export interface MarketOverviewItem {
  symbol: string;
  asset_class: "forex" | "stock";
  bid: number;
  ask: number;
  spread: number;
  change_pct: number;
  trend: string;
  volume?: number;
}

export interface AppNotification {
  id: string;
  channel: string;
  title: string;
  body?: string;
  payload?: Record<string, unknown>;
  is_read: boolean;
  sent_at: string;
}

export interface NotificationPreferences {
  channels: string[];
  telegram_chat_id?: string | null;
  email_enabled: boolean;
  signal_alerts: boolean;
  trade_alerts: boolean;
  risk_alerts: boolean;
  market_commentary: boolean;
}

export async function fetchPublicForex(): Promise<MarketOverviewItem[]> {
  const res = await fetch(`${API_URL}/api/v1/market/public/forex`);
  if (!res.ok) throw new Error("Failed to fetch forex data");
  return res.json();
}

export async function fetchPublicStocks(): Promise<MarketOverviewItem[]> {
  const res = await fetch(`${API_URL}/api/v1/market/public/stocks`);
  if (!res.ok) throw new Error("Failed to fetch stock data");
  return res.json();
}

export async function demoLogin(): Promise<void> {
  const res = await fetch(`${API_URL}/api/v1/auth/demo`, { method: "POST" });
  if (!res.ok) throw new Error("Demo login failed");
  const data = await res.json();
  setToken(data.access_token);
}

export async function fetchNotifications(): Promise<AppNotification[]> {
  return api<AppNotification[]>("/notifications/");
}

export async function fetchUnreadCount(): Promise<number> {
  const data = await api<{ count: number }>("/notifications/unread-count");
  return data.count;
}

export async function markNotificationRead(id: string): Promise<void> {
  await api(`/notifications/${id}/read`, { method: "POST" });
}

export async function markAllNotificationsRead(): Promise<void> {
  await api("/notifications/read-all", { method: "POST" });
}

export async function fetchNotificationPreferences(): Promise<NotificationPreferences> {
  return api<NotificationPreferences>("/notifications/preferences");
}

export async function updateNotificationPreferences(
  prefs: Partial<NotificationPreferences>
): Promise<NotificationPreferences> {
  return api<NotificationPreferences>("/notifications/preferences", {
    method: "PATCH",
    body: JSON.stringify(prefs),
  });
}

export async function sendTestNotification(): Promise<Record<string, unknown>> {
  return api("/notifications/test", { method: "POST" });
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

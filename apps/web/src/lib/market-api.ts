import { api, getToken, setToken } from "./api";
import { API_BASE, type AssetClass } from "./constants";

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
  const res = await fetch(`${API_BASE}/market/public/forex`);
  if (!res.ok) throw new Error("Failed to fetch forex data");
  return res.json();
}

export async function fetchPublicStocks(): Promise<MarketOverviewItem[]> {
  const res = await fetch(`${API_BASE}/market/public/stocks`);
  if (!res.ok) throw new Error("Failed to fetch stock data");
  return res.json();
}

export async function loginAccount(email: string, password: string) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error("Invalid credentials");
  const data = await res.json();
  setToken(data.access_token);
}

export async function demoLogin(): Promise<void> {
  const res = await fetch(`${API_BASE}/auth/demo`, { method: "POST" });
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

export interface DashboardStats {
  total_pnl: number;
  win_rate: number;
  open_trades: number;
  signals_today: number;
  daily_drawdown_pct: number;
  portfolio_equity: number;
}

export interface SignalItem {
  id: string;
  symbol: string;
  asset_class: "forex" | "stock";
  direction: string;
  confidence: number;
  entry_price?: number | null;
  stop_loss?: number | null;
  take_profit?: number | null;
  timeframe: string;
  rationale?: string | null;
  created_at: string;
}

export interface TradeItem {
  id: string;
  symbol: string;
  asset_class: "forex" | "stock";
  direction: string;
  mode: string;
  status: string;
  entry_price?: number | null;
  stop_loss?: number | null;
  take_profit?: number | null;
  lot_size: number;
  pnl?: number | null;
  opened_at?: string | null;
}

export interface EquityCurvePoint {
  day: string;
  equity: number;
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
  return api<DashboardStats>("/dashboard/stats");
}

export async function fetchEquityCurve(): Promise<EquityCurvePoint[]> {
  return api<EquityCurvePoint[]>("/dashboard/equity-curve");
}

export async function fetchSignals(limit = 10, assetClass?: AssetClass): Promise<SignalItem[]> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (assetClass) params.set("asset_class", assetClass);
  return api<SignalItem[]>(`/signals/?${params}`);
}

export async function fetchTrades(assetClass?: AssetClass): Promise<TradeItem[]> {
  const params = new URLSearchParams();
  if (assetClass) params.set("asset_class", assetClass);
  const qs = params.toString();
  return api<TradeItem[]>(`/trades/${qs ? `?${qs}` : ""}`);
}

export interface AuthUser {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
  onboarding_completed: boolean;
}

export async function fetchMe(): Promise<AuthUser> {
  return api<AuthUser>("/auth/me");
}

export async function registerAccount(email: string, password: string, fullName: string) {
  const data = await api<{ access_token: string }>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password, full_name: fullName }),
  });
  setToken(data.access_token);
}

export async function completeOnboarding(riskPct: number) {
  return api<AuthUser>("/auth/onboarding", {
    method: "POST",
    body: JSON.stringify({ risk_pct: riskPct, max_open_trades: 5 }),
  });
}

export async function generateSignal(payload: {
  symbol: string;
  asset_class: AssetClass;
  timeframe: string;
}): Promise<SignalItem> {
  return api<SignalItem>("/signals/generate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function executePaperTrade(signalId: string) {
  return api<TradeItem>("/trades/execute", {
    method: "POST",
    body: JSON.stringify({ signal_id: signalId, mode: "paper" }),
  });
}

export async function closeTrade(tradeId: string) {
  return api<TradeItem>(`/trades/${tradeId}/close`, { method: "POST" });
}

export interface RiskProfile {
  max_daily_drawdown_pct: number;
  max_risk_per_trade_pct: number;
  max_open_trades: number;
  max_spread_pips: number;
  emergency_shutdown: boolean;
  open_trades: number;
  daily_pnl: number;
  daily_drawdown_pct: number;
  account_balance: number;
}

export async function fetchRisk(): Promise<RiskProfile> {
  return api<RiskProfile>("/dashboard/risk");
}

export async function updateRisk(data: Partial<RiskProfile>): Promise<RiskProfile> {
  return api<RiskProfile>("/dashboard/risk", { method: "PATCH", body: JSON.stringify(data) });
}

export interface BacktestResult {
  id: string;
  symbol: string;
  win_rate: number | null;
  profit_factor: number | null;
  sharpe_ratio: number | null;
  max_drawdown_pct: number | null;
  final_balance: number | null;
  equity_curve: { day?: string; time?: string; equity: number }[] | null;
  status: string;
}

export async function runBacktest(payload: {
  symbol: string;
  asset_class: AssetClass;
  timeframe: string;
  start_date: string;
  end_date: string;
}): Promise<BacktestResult> {
  return api<BacktestResult>("/backtest/run", { method: "POST", body: JSON.stringify(payload) });
}

export interface SubscriptionInfo {
  tier: string;
  status: string;
  current_period_end: string | null;
  billing_configured: boolean;
}

export async function fetchSubscription(): Promise<SubscriptionInfo> {
  return api<SubscriptionInfo>("/billing/subscription");
}

export async function startCheckout(tier: string) {
  return api<{ checkout_url: string | null; tier?: string; status?: string }>(
    `/billing/checkout?tier=${encodeURIComponent(tier)}`,
    { method: "POST" }
  );
}

export interface JournalEntry {
  id: string;
  title: string | null;
  content: string | null;
  mood: string | null;
  tags: string[];
  created_at: string;
}

export async function fetchJournal(): Promise<JournalEntry[]> {
  return api<JournalEntry[]>("/journal/");
}

export async function createJournal(title: string, content: string, mood: string) {
  return api<JournalEntry>("/journal/", {
    method: "POST",
    body: JSON.stringify({ title, content, mood }),
  });
}

export interface CalendarEvent {
  id: string;
  event_name: string;
  currency: string | null;
  impact: string | null;
  forecast: string | null;
  previous: string | null;
  event_time: string;
}

export async function fetchCalendar(): Promise<CalendarEvent[]> {
  return api<CalendarEvent[]>("/calendar/events");
}

export interface MarketStrategy {
  id: string;
  name: string;
  description: string | null;
  author: string;
  price: number;
  rating: number;
  subscribers: number;
  win_rate: number | null;
}

export async function fetchStrategies(): Promise<MarketStrategy[]> {
  return api<MarketStrategy[]>("/marketplace/");
}

export async function subscribeStrategy(id: string): Promise<MarketStrategy> {
  return api<MarketStrategy>(`/marketplace/${id}/subscribe`, { method: "POST" });
}

export interface VaultKey {
  id: string;
  name: string;
  prefix: string;
  permissions: string[];
  status: string;
  last_used_at: string | null;
  created_at: string;
  plaintext?: string | null;
}

export async function fetchVaultKeys(): Promise<VaultKey[]> {
  return api<VaultKey[]>("/vault/keys");
}

export async function mintVaultKey(name: string, permission: string) {
  return api<VaultKey>("/vault/keys", { method: "POST", body: JSON.stringify({ name, permission }) });
}

export async function revokeVaultKey(id: string) {
  return api<VaultKey>(`/vault/keys/${id}`, { method: "DELETE" });
}

export interface VaultBroker {
  id: string;
  provider: string;
  label: string | null;
  account_mask: string;
  status: string;
  is_demo: boolean;
  last_sync_at: string | null;
}

export async function fetchBrokers(): Promise<VaultBroker[]> {
  return api<VaultBroker[]>("/vault/brokers");
}

export async function toggleBroker(id: string) {
  return api<VaultBroker>(`/vault/brokers/${id}/toggle`, { method: "POST" });
}

export interface WebhookEndpoint {
  id: string;
  name: string;
  kind: "inbound" | "outbound";
  url: string;
  events: string[];
  status: string;
  secret_prefix: string;
  last_delivery_at: string | null;
  plaintext_secret?: string | null;
}

export interface WebhookDelivery {
  id: string;
  endpoint_id: string;
  event: string;
  status: string;
  status_code: number | null;
  latency_ms: number | null;
  received_at: string;
  payload_preview: string | null;
}

export async function fetchWebhookEndpoints(): Promise<WebhookEndpoint[]> {
  return api<WebhookEndpoint[]>("/webhooks/endpoints");
}

export async function createWebhookEndpoint(name: string, url: string, event: string) {
  return api<WebhookEndpoint>("/webhooks/endpoints", {
    method: "POST",
    body: JSON.stringify({ name, url, event }),
  });
}

export async function toggleWebhookEndpoint(id: string) {
  return api<WebhookEndpoint>(`/webhooks/endpoints/${id}/toggle`, { method: "POST" });
}

export async function deleteWebhookEndpoint(id: string) {
  return api(`/webhooks/endpoints/${id}`, { method: "DELETE" });
}

export async function fetchWebhookDeliveries(): Promise<WebhookDelivery[]> {
  return api<WebhookDelivery[]>("/webhooks/deliveries");
}

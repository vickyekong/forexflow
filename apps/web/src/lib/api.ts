import { API_BASE } from "@/lib/constants";

const TOKEN_KEY = "forexflow_token";
const SESSION_COOKIE = "forexflow_session";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function writeSessionCookie(present: boolean) {
  if (typeof document === "undefined") return;
  document.cookie = present
    ? `${SESSION_COOKIE}=1; Path=/; SameSite=Lax; Max-Age=2592000`
    : `${SESSION_COOKIE}=; Path=/; SameSite=Lax; Max-Age=0`;
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
  writeSessionCookie(true);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
  writeSessionCookie(false);
}

function redirectToLogin() {
  if (typeof window === "undefined") return;
  const path = window.location.pathname;
  if (path.startsWith("/login") || path.startsWith("/onboarding") || path === "/") return;
  window.location.replace("/login");
}

export async function api<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Request failed" }));
    const detail = err.detail;
    const message =
      typeof detail === "string"
        ? detail
        : Array.isArray(detail)
          ? detail.map((d: { msg?: string }) => d.msg).filter(Boolean).join(", ") || "Request failed"
          : `HTTP ${res.status}`;
    if (res.status === 401) {
      clearToken();
      redirectToLogin();
    }
    throw new ApiError(res.status, message);
  }
  return res.json();
}

export const demoStats = {
  total_pnl: 2847.5,
  win_rate: 0.68,
  open_trades: 3,
  signals_today: 12,
  daily_drawdown_pct: 1.2,
  portfolio_equity: 12847.5,
};

export const demoMarket = [
  { symbol: "EUR/USD", asset_class: "forex" as const, bid: 1.08452, ask: 1.08467, spread: 0.00015, change_pct: 0.12, trend: "bullish" },
  { symbol: "GBP/USD", asset_class: "forex" as const, bid: 1.26481, ask: 1.26498, spread: 0.00017, change_pct: -0.08, trend: "bearish" },
  { symbol: "USD/JPY", asset_class: "forex" as const, bid: 149.452, ask: 149.468, spread: 0.016, change_pct: 0.25, trend: "bullish" },
  { symbol: "AUD/USD", asset_class: "forex" as const, bid: 0.65421, ask: 0.65438, spread: 0.00017, change_pct: -0.15, trend: "bearish" },
];

export const demoStocks = [
  { symbol: "AAPL", asset_class: "stock" as const, bid: 189.42, ask: 189.44, spread: 0.02, change_pct: 0.85, trend: "bullish" },
  { symbol: "NVDA", asset_class: "stock" as const, bid: 875.20, ask: 875.35, spread: 0.15, change_pct: 1.42, trend: "bullish" },
  { symbol: "TSLA", asset_class: "stock" as const, bid: 248.10, ask: 248.18, spread: 0.08, change_pct: -0.62, trend: "bearish" },
  { symbol: "SPY", asset_class: "stock" as const, bid: 528.75, ask: 528.79, spread: 0.04, change_pct: 0.18, trend: "neutral" },
];

export const demoSignals = [
  {
    id: "1", symbol: "EUR/USD", asset_class: "forex" as const, direction: "BUY" as const, confidence: 0.78,
    entry_price: 1.0845, stop_loss: 1.0820, take_profit: 1.0890,
    timeframe: "1h", rationale: "Bullish trend with RSI at 42. MACD histogram positive.",
    created_at: new Date().toISOString(),
  },
  {
    id: "2", symbol: "GBP/USD", asset_class: "forex" as const, direction: "SELL" as const, confidence: 0.72,
    entry_price: 1.2650, stop_loss: 1.2680, take_profit: 1.2590,
    timeframe: "4h", rationale: "Bearish engulfing at resistance. RSI overbought at 71.",
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: "4", symbol: "NVDA", asset_class: "stock" as const, direction: "BUY" as const, confidence: 0.83,
    entry_price: 875.20, stop_loss: 862.50, take_profit: 898.00,
    timeframe: "1h", rationale: "Strong bullish trend on equity. Price above all major MAs.",
    created_at: new Date(Date.now() - 1800000).toISOString(),
  },
  {
    id: "5", symbol: "AAPL", asset_class: "stock" as const, direction: "BUY" as const, confidence: 0.74,
    entry_price: 189.40, stop_loss: 186.80, take_profit: 194.50,
    timeframe: "4h", rationale: "Hammer pattern at support. RSI recovering from oversold.",
    created_at: new Date(Date.now() - 5400000).toISOString(),
  },
];

export const demoEquityCurve = Array.from({ length: 30 }, (_, i) => ({
  day: `Day ${i + 1}`,
  equity: 10000 + i * 95 + Math.sin(i) * 200,
}));

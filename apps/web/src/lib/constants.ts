/** Local dev uses full host; on Vercel, NEXT_PUBLIC_API_URL is the route prefix (e.g. /api/v1). */
function resolveApiBase(): string {
  const env = process.env.NEXT_PUBLIC_API_URL;
  if (env?.startsWith("http")) return `${env.replace(/\/$/, "")}/api/v1`;
  if (env) return env.replace(/\/$/, "");
  return "http://localhost:8000/api/v1";
}

export const API_BASE = resolveApiBase();
export const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:4000";

export const FOREX_PAIRS = [
  "EUR/USD", "GBP/USD", "USD/JPY", "AUD/USD", "USD/CAD", "USD/CHF",
];

export const STOCK_SYMBOLS = [
  "AAPL", "MSFT", "GOOGL", "AMZN", "TSLA", "NVDA", "META", "JPM", "V", "SPY",
];

export const TIMEFRAMES = ["1m", "5m", "15m", "1h", "4h", "1d"] as const;

export type AssetClass = "forex" | "stock";

export function symbolsForAssetClass(assetClass: AssetClass): string[] {
  return assetClass === "stock" ? STOCK_SYMBOLS : FOREX_PAIRS;
}

export function quantityLabel(assetClass: AssetClass): string {
  return assetClass === "stock" ? "Shares" : "Lots";
}

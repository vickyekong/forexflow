export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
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

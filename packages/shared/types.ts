export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
export const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:4000";

export const FOREX_PAIRS = [
  "EUR/USD", "GBP/USD", "USD/JPY", "AUD/USD", "USD/CAD", "USD/CHF",
  "NZD/USD", "EUR/GBP", "EUR/JPY", "GBP/JPY",
];

export const TIMEFRAMES = ["1m", "5m", "15m", "1h", "4h", "1d"] as const;

export type Timeframe = (typeof TIMEFRAMES)[number];

export interface Signal {
  id: string;
  symbol: string;
  direction: "BUY" | "SELL" | "HOLD";
  confidence: number;
  entry_price?: number;
  stop_loss?: number;
  take_profit?: number;
  timeframe: string;
  rationale?: string;
  indicators?: Record<string, unknown>;
  created_at: string;
}

export interface Trade {
  id: string;
  symbol: string;
  direction: string;
  mode: string;
  status: string;
  entry_price?: number;
  stop_loss?: number;
  take_profit?: number;
  lot_size: number;
  pnl?: number;
  opened_at?: string;
}

export interface DashboardStats {
  total_pnl: number;
  win_rate: number;
  open_trades: number;
  signals_today: number;
  daily_drawdown_pct: number;
  portfolio_equity: number;
}

export interface MarketOverview {
  symbol: string;
  bid: number;
  ask: number;
  spread: number;
  change_pct: number;
  trend: string;
}

export interface BacktestResult {
  id: string;
  symbol: string;
  win_rate?: number;
  profit_factor?: number;
  sharpe_ratio?: number;
  max_drawdown_pct?: number;
  final_balance?: number;
  equity_curve?: { time: string; equity: number }[];
  status: string;
}

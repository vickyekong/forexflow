import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value);
}

export function formatPercent(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

export function formatPrice(value: number, symbol: string) {
  if (!symbol.includes("/")) {
    return value.toFixed(2);
  }
  const decimals = symbol.includes("JPY") ? 3 : 5;
  return value.toFixed(decimals);
}

export function getDirectionColor(direction: string) {
  if (direction === "BUY") return "text-emerald-400";
  if (direction === "SELL") return "text-red-400";
  return "text-amber-400";
}

export function getDirectionBg(direction: string) {
  if (direction === "BUY") return "bg-emerald-500/10 border-emerald-500/30 text-emerald-400";
  if (direction === "SELL") return "bg-red-500/10 border-red-500/30 text-red-400";
  return "bg-amber-500/10 border-amber-500/30 text-amber-400";
}

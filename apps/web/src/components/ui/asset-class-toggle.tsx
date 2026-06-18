"use client";

import { cn } from "@/lib/utils";

export type AssetClass = "forex" | "stock";

interface AssetClassToggleProps {
  value: AssetClass;
  onChange: (value: AssetClass) => void;
  className?: string;
}

export function AssetClassToggle({ value, onChange, className }: AssetClassToggleProps) {
  return (
    <div className={cn("inline-flex rounded-xl border border-white/10 bg-white/5 p-1", className)}>
      {(["forex", "stock"] as const).map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          className={cn(
            "rounded-lg px-4 py-2 text-sm font-medium capitalize transition-all",
            value === option
              ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/25"
              : "text-zinc-400 hover:text-white"
          )}
        >
          {option === "forex" ? "Forex" : "Stocks"}
        </button>
      ))}
    </div>
  );
}

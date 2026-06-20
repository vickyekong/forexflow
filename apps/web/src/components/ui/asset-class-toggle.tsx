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
    <div className={cn("inline-flex rounded-md border border-border bg-surface p-1", className)}>
      {(["forex", "stock"] as const).map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          className={cn(
            "rounded px-4 py-2 text-sm font-medium capitalize transition-all",
            value === option
              ? "btn-gradient shadow-lg shadow-purple/20"
              : "text-muted hover:text-lilac"
          )}
        >
          {option === "forex" ? "Forex" : "Stocks"}
        </button>
      ))}
    </div>
  );
}

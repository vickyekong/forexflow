"use client";

import { useState, type ReactNode } from "react";
import { Check, Copy, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { GlassCard } from "@/components/ui/glass-card";
import type { BrokerStatus, DeliveryStatus, VaultKeyStatus, WebhookStatus } from "./types";

export function VelocityPanel({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <GlassCard className={cn("p-6", className)}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">{title}</h2>
          {description && <p className="mt-1 text-sm text-muted">{description}</p>}
        </div>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </GlassCard>
  );
}

export function MetricStat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <GlassCard className="p-4" hover>
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-foreground">{value}</p>
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </GlassCard>
  );
}

const statusStyles: Record<WebhookStatus | VaultKeyStatus | BrokerStatus | DeliveryStatus, string> = {
  active: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  connected: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  delivered: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  paused: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  pending: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  failing: "border-red-500/30 bg-red-500/10 text-red-400",
  failed: "border-red-500/30 bg-red-500/10 text-red-400",
  revoked: "border-border bg-surface text-muted",
  disconnected: "border-border bg-surface text-muted",
};

export function StatusPill({
  status,
}: {
  status: WebhookStatus | VaultKeyStatus | BrokerStatus | DeliveryStatus;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wide",
        statusStyles[status]
      )}
    >
      {status}
    </span>
  );
}

export function CopyField({
  label,
  value,
  secret = false,
  mono = true,
}: {
  label: string;
  value: string;
  secret?: boolean;
  mono?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const display = secret && !revealed ? maskSecret(value) : value;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div>
      <label className="text-[11px] font-medium uppercase tracking-wider text-muted">{label}</label>
      <div className="mt-1 flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2">
        <code className={cn("min-w-0 flex-1 truncate text-sm text-foreground", mono && "font-mono")}>
          {display}
        </code>
        {secret && (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            className="rounded p-1 text-muted hover:bg-card hover:text-foreground"
            aria-label={revealed ? "Hide value" : "Reveal value"}
          >
            {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
        )}
        <button
          type="button"
          onClick={copy}
          className="rounded p-1 text-muted hover:bg-card hover:text-foreground"
          aria-label="Copy value"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
}

export function fieldClassName() {
  return "mt-1 w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm text-foreground outline-none focus:border-purple/50";
}

export function maskSecret(value: string) {
  if (value.length <= 8) return "••••••••";
  return `${value.slice(0, 7)}••••••••${value.slice(-4)}`;
}

export function formatRelative(iso: string | null) {
  if (!iso) return "Never";
  const delta = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(delta / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

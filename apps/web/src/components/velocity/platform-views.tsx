"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { KeyRound, Link2, Plus, RefreshCw, ShieldCheck, Trash2, Webhook } from "lucide-react";
import { Button } from "@/components/ui/glass-card";
import { API_BASE } from "@/lib/constants";
import {
  createWebhookEndpoint,
  deleteWebhookEndpoint,
  fetchBrokers,
  fetchVaultKeys,
  fetchWebhookDeliveries,
  fetchWebhookEndpoints,
  mintVaultKey,
  revokeVaultKey,
  toggleBroker,
  toggleWebhookEndpoint,
  type VaultBroker,
  type VaultKey,
  type WebhookDelivery,
  type WebhookEndpoint,
} from "@/lib/market-api";
import {
  CopyField,
  MetricStat,
  StatusPill,
  VelocityPanel,
  fieldClassName,
  formatRelative,
  maskSecret,
} from "./primitives";
import type { BrokerStatus, DeliveryStatus, VaultKeyStatus, WebhookStatus } from "./types";

const inboundUrl = `${API_BASE}/webhooks/tradingview`;

function asWebhookStatus(value: string): WebhookStatus {
  if (value === "paused" || value === "failing" || value === "active") return value;
  return "active";
}

function asKeyStatus(value: string): VaultKeyStatus {
  return value === "revoked" ? "revoked" : "active";
}

function asBrokerStatus(value: string): BrokerStatus {
  return value === "connected" ? "connected" : "disconnected";
}

function asDeliveryStatus(value: string): DeliveryStatus {
  if (value === "failed" || value === "pending" || value === "delivered") return value;
  return "delivered";
}

function providerLabel(provider: string) {
  const labels: Record<string, string> = {
    oanda: "OANDA",
    mt5: "MetaTrader 5",
    binance: "Binance",
    interactive_brokers: "Interactive Brokers",
  };
  return labels[provider] ?? provider;
}

export function WebhooksPlatformView() {
  const [endpoints, setEndpoints] = useState<WebhookEndpoint[]>([]);
  const [deliveries, setDeliveries] = useState<WebhookDelivery[]>([]);
  const [inboundSecret, setInboundSecret] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const [nextEndpoints, nextDeliveries] = await Promise.all([
        fetchWebhookEndpoints(),
        fetchWebhookDeliveries(),
      ]);
      setEndpoints(nextEndpoints);
      setDeliveries(nextDeliveries);
      const inbound = nextEndpoints.find((item) => item.kind === "inbound" && item.plaintext_secret);
      if (inbound?.plaintext_secret) setInboundSecret(inbound.plaintext_secret);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load webhooks");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const inbound = endpoints.find((item) => item.kind === "inbound");
  const outbound = endpoints.filter((item) => item.kind === "outbound");
  const failing = endpoints.filter((item) => item.status === "failing").length;

  const addOutbound = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const url = String(data.get("url") ?? "").trim();
    const eventName = String(data.get("event") ?? "signal.created");
    try {
      const created = await createWebhookEndpoint(name, url, eventName);
      setEndpoints((prev) => [created, ...prev]);
      event.currentTarget.reset();
      setNotice(`Created outbound endpoint “${created.name}”.`);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Create failed");
    }
  };

  return (
    <div className="space-y-6">
      {error && <p className="text-sm text-red-400">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricStat label="Endpoints" value={String(endpoints.length)} hint="Inbound + outbound" />
        <MetricStat label="Deliveries" value={String(deliveries.length)} hint="Recent log" />
        <MetricStat label="Failing" value={String(failing)} hint={failing ? "Retry outbound destinations" : "All destinations healthy"} />
      </div>

      <VelocityPanel title="Inbound TradingView" description="POST alerts to the FastAPI receiver. Header: X-Webhook-Secret." action={<Webhook className="h-4 w-4 text-lilac" />}>
        <div className="space-y-4">
          <CopyField label="Endpoint URL" value={inboundUrl} />
          <CopyField label="Signing secret" value={inboundSecret || `${inbound?.secret_prefix ?? "tvsec_"}••••`} secret />
          <p className="text-xs text-muted">A secret is shown once when the inbound endpoint is first created. Alerts create a signal and attempt a paper fill.</p>
        </div>
      </VelocityPanel>

      <VelocityPanel title="Outbound destinations" description="Fan signals, fills, and risk events to your own automation.">
        <form onSubmit={addOutbound} className="space-y-3">
          <div className="grid gap-3 md:grid-cols-[1fr_1.4fr_auto] md:items-end">
            <div>
              <label htmlFor="webhook-name" className="text-[11px] uppercase tracking-wider text-muted">Name</label>
              <input id="webhook-name" name="name" className={fieldClassName()} placeholder="Desk Slack relay" />
            </div>
            <div>
              <label htmlFor="webhook-url" className="text-[11px] uppercase tracking-wider text-muted">Destination URL</label>
              <input id="webhook-url" name="url" className={fieldClassName()} placeholder="https://example.com/hooks/fx" />
            </div>
            <Button type="submit"><Plus className="h-3.5 w-3.5" /> Add</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select id="webhook-event" name="event" defaultValue="signal.created" className={`${fieldClassName()} max-w-xs`}>
              <option value="signal.created">signal.created</option>
              <option value="trade.opened">trade.opened</option>
              <option value="trade.closed">trade.closed</option>
              <option value="risk.drawdown">risk.drawdown</option>
            </select>
            {notice && <p className="text-sm text-lilac">{notice}</p>}
          </div>
        </form>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted">
                <th className="pb-2 font-medium">Name</th>
                <th className="pb-2 font-medium">URL</th>
                <th className="pb-2 font-medium">Events</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 font-medium">Last delivery</th>
                <th className="pb-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {outbound.map((item) => (
                <tr key={item.id} className="border-b border-border/70">
                  <td className="py-3 font-medium text-foreground">{item.name}</td>
                  <td className="py-3 font-mono text-xs text-muted">{item.url}</td>
                  <td className="py-3 text-xs text-muted">{item.events.join(", ")}</td>
                  <td className="py-3"><StatusPill status={asWebhookStatus(item.status)} /></td>
                  <td className="py-3 text-xs text-muted">{formatRelative(item.last_delivery_at)}</td>
                  <td className="py-3">
                    <div className="flex justify-end gap-1">
                      <Button type="button" variant="ghost" size="sm" onClick={async () => {
                        const updated = await toggleWebhookEndpoint(item.id);
                        setEndpoints((prev) => prev.map((ep) => (ep.id === updated.id ? updated : ep)));
                      }}>
                        {item.status === "paused" ? "Resume" : "Pause"}
                      </Button>
                      <button type="button" onClick={async () => {
                        await deleteWebhookEndpoint(item.id);
                        setEndpoints((prev) => prev.filter((ep) => ep.id !== item.id));
                      }} className="rounded p-1.5 text-muted hover:bg-surface hover:text-red-400" aria-label={`Remove ${item.name}`}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </VelocityPanel>

      <VelocityPanel title="Recent deliveries" description="Latest inbound alerts and outbound attempts.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted">
                <th className="pb-2 font-medium">Event</th>
                <th className="pb-2 font-medium">Endpoint</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 font-medium">Latency</th>
                <th className="pb-2 font-medium">When</th>
                <th className="pb-2 font-medium">Payload</th>
              </tr>
            </thead>
            <tbody>
              {deliveries.map((item) => {
                const endpoint = endpoints.find((ep) => ep.id === item.endpoint_id);
                return (
                  <tr key={item.id} className="border-b border-border/70">
                    <td className="py-3 font-mono text-xs text-lilac">{item.event}</td>
                    <td className="py-3 text-foreground">{endpoint?.name ?? item.endpoint_id}</td>
                    <td className="py-3"><StatusPill status={asDeliveryStatus(item.status)} /></td>
                    <td className="py-3 font-mono text-xs text-muted">{item.latency_ms != null ? `${item.latency_ms}ms` : "—"}</td>
                    <td className="py-3 text-xs text-muted">{formatRelative(item.received_at)}</td>
                    <td className="py-3 font-mono text-[11px] text-muted">{item.payload_preview}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </VelocityPanel>
    </div>
  );
}

export function VaultPlatformView() {
  const [keys, setKeys] = useState<VaultKey[]>([]);
  const [brokers, setBrokers] = useState<VaultBroker[]>([]);
  const [revealed, setRevealed] = useState<VaultKey | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const [nextKeys, nextBrokers] = await Promise.all([fetchVaultKeys(), fetchBrokers()]);
      setKeys(nextKeys);
      setBrokers(nextBrokers);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load vault");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const activeKeys = useMemo(() => keys.filter((key) => key.status === "active").length, [keys]);
  const connectedBrokers = brokers.filter((broker) => broker.status === "connected").length;

  const mintKey = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const permission = String(data.get("permission") ?? "signals:read");
    try {
      const next = await mintVaultKey(name, permission);
      setKeys((prev) => [next, ...prev]);
      setRevealed(next);
      event.currentTarget.reset();
      setNotice("Copy the secret now. It will not be shown again.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Mint failed");
    }
  };

  return (
    <div className="space-y-6">
      {error && <p className="text-sm text-red-400">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricStat label="Active API keys" value={String(activeKeys)} hint="Hashed at rest · prefix only in UI" />
        <MetricStat label="Broker links" value={`${connectedBrokers}/${brokers.length || 3}`} hint="Encrypted credentials blob" />
        <MetricStat label="Vault" value="Live" hint="api_keys + broker_accounts" />
      </div>

      {revealed?.plaintext && (
        <VelocityPanel title="New secret — copy once" description="This plaintext is held only in this session." action={<ShieldCheck className="h-4 w-4 text-lilac" />}>
          <CopyField label={revealed.name} value={revealed.plaintext} secret />
        </VelocityPanel>
      )}

      <VelocityPanel title="API keys" description="Maps to the api_keys table. Permissions are stored as JSON." action={<KeyRound className="h-4 w-4 text-lilac" />}>
        <form onSubmit={mintKey} className="grid gap-3 md:grid-cols-[1fr_auto_auto] md:items-end">
          <div>
            <label htmlFor="vault-key-name" className="text-[11px] uppercase tracking-wider text-muted">Key name</label>
            <input id="vault-key-name" name="name" className={fieldClassName()} placeholder="CI paper trader" required />
          </div>
          <div>
            <label htmlFor="vault-key-permission" className="text-[11px] uppercase tracking-wider text-muted">Permission</label>
            <select id="vault-key-permission" name="permission" defaultValue="signals:read" className={fieldClassName()}>
              <option value="signals:read">signals:read</option>
              <option value="trades:write">trades:write</option>
              <option value="webhooks:write">webhooks:write</option>
              <option value="dashboard:read">dashboard:read</option>
            </select>
          </div>
          <Button type="submit"><Plus className="h-3.5 w-3.5" /> Mint key</Button>
        </form>
        {notice && <p className="mt-3 text-sm text-lilac">{notice}</p>}

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted">
                <th className="pb-2 font-medium">Name</th>
                <th className="pb-2 font-medium">Prefix</th>
                <th className="pb-2 font-medium">Permissions</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 font-medium">Last used</th>
                <th className="pb-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {keys.map((key) => (
                <tr key={key.id} className="border-b border-border/70">
                  <td className="py-3 font-medium text-foreground">{key.name}</td>
                  <td className="py-3 font-mono text-xs text-lilac">{maskSecret(`${key.prefix}abcd1234`)}</td>
                  <td className="py-3 text-xs text-muted">{key.permissions.join(", ")}</td>
                  <td className="py-3"><StatusPill status={asKeyStatus(key.status)} /></td>
                  <td className="py-3 text-xs text-muted">{formatRelative(key.last_used_at)}</td>
                  <td className="py-3 text-right">
                    <Button type="button" variant="ghost" size="sm" disabled={key.status === "revoked"} onClick={async () => {
                      const updated = await revokeVaultKey(key.id);
                      setKeys((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
                    }}>Revoke</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </VelocityPanel>

      <VelocityPanel title="Broker credentials" description="Encrypted blobs on broker_accounts. Live keys never render in full." action={<Link2 className="h-4 w-4 text-lilac" />}>
        <div className="grid gap-4 lg:grid-cols-3">
          {brokers.map((broker) => (
            <div key={broker.id} className="rounded-lg border border-border bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">{providerLabel(broker.provider)}</p>
                  <p className="mt-0.5 text-xs text-muted">{broker.label}</p>
                </div>
                <StatusPill status={asBrokerStatus(broker.status)} />
              </div>
              <p className="mt-4 font-mono text-xs text-lilac">{broker.account_mask}</p>
              <p className="mt-1 text-[11px] text-muted">
                {broker.is_demo ? "Practice / demo" : "Live"} · synced {formatRelative(broker.last_sync_at)}
              </p>
              <Button type="button" variant={broker.status === "connected" ? "secondary" : "primary"} size="sm" className="mt-4 w-full" onClick={async () => {
                const updated = await toggleBroker(broker.id);
                setBrokers((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
              }}>
                {broker.status === "connected" ? <><Trash2 className="h-3.5 w-3.5" /> Disconnect</> : <><RefreshCw className="h-3.5 w-3.5" /> Connect</>}
              </Button>
            </div>
          ))}
        </div>
      </VelocityPanel>
    </div>
  );
}

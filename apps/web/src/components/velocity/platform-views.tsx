"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  KeyRound,
  Link2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Webhook,
} from "lucide-react";
import { Button } from "@/components/ui/glass-card";
import { API_BASE } from "@/lib/constants";
import {
  CopyField,
  MetricStat,
  StatusPill,
  VelocityPanel,
  fieldClassName,
  formatRelative,
  maskSecret,
} from "./primitives";
import type {
  BrokerProvider,
  VaultApiKey,
  VaultBroker,
  WebhookDelivery,
  WebhookEndpoint,
} from "./types";

const inboundUrl = `${API_BASE}/webhooks/tradingview`;

const seedEndpoints: WebhookEndpoint[] = [
  {
    id: "wh_tv_in",
    name: "TradingView ingest",
    kind: "inbound",
    url: inboundUrl,
    events: ["alert.buy", "alert.sell"],
    status: "active",
    secretPrefix: "tvsec_8c",
    lastDeliveryAt: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
  },
  {
    id: "wh_signals_out",
    name: "Signal fan-out",
    kind: "outbound",
    url: "https://hooks.trigga.example/signals",
    events: ["signal.created", "trade.opened"],
    status: "active",
    secretPrefix: "whsec_2f",
    lastDeliveryAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
  },
  {
    id: "wh_risk_out",
    name: "Risk alerts",
    kind: "outbound",
    url: "https://ops.example.com/fx-risk",
    events: ["risk.drawdown", "risk.shutdown"],
    status: "failing",
    secretPrefix: "whsec_91",
    lastDeliveryAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
];

const seedDeliveries: WebhookDelivery[] = [
  {
    id: "dlv_1",
    endpointId: "wh_tv_in",
    event: "alert.buy",
    status: "delivered",
    statusCode: 202,
    latencyMs: 48,
    receivedAt: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
    payloadPreview: '{ "symbol": "EURUSD", "action": "buy", "price": 1.0851 }',
  },
  {
    id: "dlv_2",
    endpointId: "wh_signals_out",
    event: "signal.created",
    status: "delivered",
    statusCode: 200,
    latencyMs: 112,
    receivedAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
    payloadPreview: '{ "symbol": "NVDA", "direction": "BUY", "confidence": 0.83 }',
  },
  {
    id: "dlv_3",
    endpointId: "wh_risk_out",
    event: "risk.drawdown",
    status: "failed",
    statusCode: 502,
    latencyMs: 1804,
    receivedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    payloadPreview: '{ "daily_drawdown_pct": 4.6, "limit": 5.0 }',
  },
];

const seedKeys: VaultApiKey[] = [
  {
    id: "key_live",
    name: "Production trading",
    prefix: "tf_live_",
    permissions: ["signals:read", "trades:write"],
    status: "active",
    lastUsedAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "key_tv",
    name: "TradingView ingest",
    prefix: "tf_tv_",
    permissions: ["webhooks:write"],
    status: "active",
    lastUsedAt: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "key_ro",
    name: "Analytics read-only",
    prefix: "tf_ro_",
    permissions: ["dashboard:read"],
    status: "active",
    lastUsedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

const seedBrokers: VaultBroker[] = [
  {
    id: "br_oanda",
    provider: "oanda",
    label: "OANDA practice",
    accountMask: "****-101-774291",
    status: "connected",
    isDemo: true,
    lastSyncAt: new Date(Date.now() - 6 * 60 * 1000).toISOString(),
  },
  {
    id: "br_mt5",
    provider: "mt5",
    label: "MetaTrader 5",
    accountMask: "Not linked",
    status: "disconnected",
    isDemo: true,
    lastSyncAt: null,
  },
  {
    id: "br_binance",
    provider: "binance",
    label: "Binance spot",
    accountMask: "bn_****8K2",
    status: "connected",
    isDemo: false,
    lastSyncAt: new Date(Date.now() - 51 * 60 * 1000).toISOString(),
  },
];

function randomToken(prefix: string, bytes = 12) {
  const alphabet = "abcdef0123456789";
  let body = "";
  for (let i = 0; i < bytes * 2; i += 1) {
    body += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `${prefix}${body}`;
}

function providerLabel(provider: BrokerProvider) {
  switch (provider) {
    case "oanda":
      return "OANDA";
    case "mt5":
      return "MetaTrader 5";
    case "binance":
      return "Binance";
    case "interactive_brokers":
      return "Interactive Brokers";
  }
}

export function WebhooksPlatformView() {
  const [endpoints, setEndpoints] = useState(seedEndpoints);
  const [deliveries] = useState(seedDeliveries);
  const [notice, setNotice] = useState("");

  const inbound = endpoints.find((item) => item.kind === "inbound");
  const outbound = endpoints.filter((item) => item.kind === "outbound");
  const failing = endpoints.filter((item) => item.status === "failing").length;

  const addOutbound = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const url = String(data.get("url") ?? "").trim();
    const eventName = String(data.get("event") ?? "signal.created");
    if (!name || !url) {
      setNotice("Name and destination URL are required.");
      return;
    }
    const next: WebhookEndpoint = {
      id: randomToken("wh_"),
      name,
      kind: "outbound",
      url,
      events: [eventName],
      status: "active",
      secretPrefix: randomToken("whsec_").slice(0, 8),
      lastDeliveryAt: null,
    };
    setEndpoints((prev) => [next, ...prev]);
    event.currentTarget.reset();
    setNotice(`Created outbound endpoint “${next.name}”. Signing secret stays in the vault.`);
  };

  const toggleStatus = (id: string) => {
    setEndpoints((prev) =>
      prev.map((item) => {
        if (item.id !== id || item.kind === "inbound") return item;
        const status = item.status === "paused" ? "active" : "paused";
        return { ...item, status };
      })
    );
  };

  const removeEndpoint = (id: string) => {
    setEndpoints((prev) => prev.filter((item) => item.id !== id || item.kind === "inbound"));
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricStat label="Endpoints" value={String(endpoints.length)} hint="Inbound + outbound" />
        <MetricStat label="Delivered (24h)" value="128" hint="TradingView + fan-out" />
        <MetricStat
          label="Failing"
          value={String(failing)}
          hint={failing ? "Retry with exponential backoff" : "All destinations healthy"}
        />
      </div>

      <VelocityPanel
        title="Inbound TradingView"
        description="POST alerts to the FastAPI receiver. Header: X-Webhook-Secret."
        action={<Webhook className="h-4 w-4 text-lilac" />}
      >
        {inbound && (
          <div className="space-y-4">
            <CopyField label="Endpoint URL" value={inbound.url} />
            <CopyField label="Signing secret" value={`${inbound.secretPrefix}4e19c2a1b0d7`} secret />
            <p className="text-xs text-muted">
              Body: <code className="font-mono text-lilac">symbol</code>,{" "}
              <code className="font-mono text-lilac">action</code>,{" "}
              <code className="font-mono text-lilac">price</code>, optional timeframe and message.
            </p>
          </div>
        )}
      </VelocityPanel>

      <VelocityPanel
        title="Outbound destinations"
        description="Fan signals, fills, and risk events to your own automation."
      >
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
            <Button type="submit">
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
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
                  <td className="py-3">
                    <StatusPill status={item.status} />
                  </td>
                  <td className="py-3 text-xs text-muted">{formatRelative(item.lastDeliveryAt)}</td>
                  <td className="py-3">
                    <div className="flex justify-end gap-1">
                      <Button type="button" variant="ghost" size="sm" onClick={() => toggleStatus(item.id)}>
                        {item.status === "paused" ? "Resume" : "Pause"}
                      </Button>
                      <button
                        type="button"
                        onClick={() => removeEndpoint(item.id)}
                        className="rounded p-1.5 text-muted hover:bg-surface hover:text-red-400"
                        aria-label={`Remove ${item.name}`}
                      >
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
                const endpoint = endpoints.find((ep) => ep.id === item.endpointId);
                return (
                  <tr key={item.id} className="border-b border-border/70">
                    <td className="py-3 font-mono text-xs text-lilac">{item.event}</td>
                    <td className="py-3 text-foreground">{endpoint?.name ?? item.endpointId}</td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <StatusPill status={item.status} />
                        {item.statusCode != null && (
                          <span className="font-mono text-[10px] text-muted">{item.statusCode}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 font-mono text-xs text-muted">
                      {item.latencyMs != null ? `${item.latencyMs}ms` : "—"}
                    </td>
                    <td className="py-3 text-xs text-muted">{formatRelative(item.receivedAt)}</td>
                    <td className="py-3 font-mono text-[11px] text-muted">{item.payloadPreview}</td>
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
  const [keys, setKeys] = useState(seedKeys);
  const [brokers, setBrokers] = useState(seedBrokers);
  const [revealed, setRevealed] = useState<VaultApiKey | null>(null);
  const [notice, setNotice] = useState("");

  const activeKeys = useMemo(() => keys.filter((key) => key.status === "active").length, [keys]);
  const connectedBrokers = brokers.filter((broker) => broker.status === "connected").length;

  const mintKey = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const keyName = String(data.get("name") ?? "").trim();
    const permission = String(data.get("permission") ?? "signals:read");
    if (!keyName) {
      setNotice("Give the key a name before minting.");
      return;
    }
    const plaintext = randomToken("tf_live_");
    const next: VaultApiKey = {
      id: randomToken("key_"),
      name: keyName,
      prefix: plaintext.slice(0, 8),
      permissions: [permission],
      status: "active",
      lastUsedAt: null,
      createdAt: new Date().toISOString(),
      plaintext,
    };
    setKeys((prev) => [next, ...prev]);
    setRevealed(next);
    event.currentTarget.reset();
    setNotice("Copy the secret now. It will not be shown again.");
  };

  const revokeKey = (id: string) => {
    setKeys((prev) => prev.map((key) => (key.id === id ? { ...key, status: "revoked", plaintext: undefined } : key)));
    setRevealed((current) => (current?.id === id ? null : current));
  };

  const toggleBroker = (id: string) => {
    setBrokers((prev) =>
      prev.map((broker) => {
        if (broker.id !== id) return broker;
        if (broker.status === "connected") {
          return { ...broker, status: "disconnected", accountMask: "Not linked", lastSyncAt: null };
        }
        return {
          ...broker,
          status: "connected",
          accountMask: `****-${Math.floor(100 + Math.random() * 900)}`,
          lastSyncAt: new Date().toISOString(),
        };
      })
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricStat label="Active API keys" value={String(activeKeys)} hint="Hashed at rest · prefix only in UI" />
        <MetricStat label="Broker links" value={`${connectedBrokers}/${brokers.length}`} hint="AES-256 credentials blob" />
        <MetricStat label="Last audit" value="12m ago" hint="api_key_create · settings_change" />
      </div>

      {revealed?.plaintext && (
        <VelocityPanel
          title="New secret — copy once"
          description="This plaintext is held only in this session. Refreshing the page hides it."
          action={<ShieldCheck className="h-4 w-4 text-lilac" />}
        >
          <CopyField label={revealed.name} value={revealed.plaintext} secret />
        </VelocityPanel>
      )}

      <VelocityPanel
        title="API keys"
        description="Maps to the api_keys table. Permissions are stored as JSON."
        action={<KeyRound className="h-4 w-4 text-lilac" />}
      >
        <form onSubmit={mintKey} className="grid gap-3 md:grid-cols-[1fr_auto_auto] md:items-end">
          <div>
            <label htmlFor="vault-key-name" className="text-[11px] uppercase tracking-wider text-muted">Key name</label>
            <input
              id="vault-key-name"
              name="name"
              className={fieldClassName()}
              placeholder="CI paper trader"
            />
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
          <Button type="submit">
            <Plus className="h-3.5 w-3.5" /> Mint key
          </Button>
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
                  <td className="py-3 font-mono text-xs text-lilac">{maskSecret(`${key.prefix}abcd1234ef`)}</td>
                  <td className="py-3 text-xs text-muted">{key.permissions.join(", ")}</td>
                  <td className="py-3">
                    <StatusPill status={key.status} />
                  </td>
                  <td className="py-3 text-xs text-muted">{formatRelative(key.lastUsedAt)}</td>
                  <td className="py-3 text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => revokeKey(key.id)}
                      disabled={key.status === "revoked"}
                    >
                      Revoke
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </VelocityPanel>

      <VelocityPanel
        title="Broker credentials"
        description="Encrypted blobs on broker_accounts.credentials_encrypted. Live keys never render in full."
        action={<Link2 className="h-4 w-4 text-lilac" />}
      >
        <div className="grid gap-4 lg:grid-cols-3">
          {brokers.map((broker) => (
            <div key={broker.id} className="rounded-lg border border-border bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">{providerLabel(broker.provider)}</p>
                  <p className="mt-0.5 text-xs text-muted">{broker.label}</p>
                </div>
                <StatusPill status={broker.status} />
              </div>
              <p className="mt-4 font-mono text-xs text-lilac">{broker.accountMask}</p>
              <p className="mt-1 text-[11px] text-muted">
                {broker.isDemo ? "Practice / demo" : "Live"} · synced {formatRelative(broker.lastSyncAt)}
              </p>
              <Button
                type="button"
                variant={broker.status === "connected" ? "secondary" : "primary"}
                size="sm"
                className="mt-4 w-full"
                onClick={() => toggleBroker(broker.id)}
              >
                {broker.status === "connected" ? (
                  <>
                    <Trash2 className="h-3.5 w-3.5" /> Disconnect
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-3.5 w-3.5" /> Connect
                  </>
                )}
              </Button>
            </div>
          ))}
        </div>
      </VelocityPanel>
    </div>
  );
}

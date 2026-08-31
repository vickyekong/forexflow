export type WebhookKind = "inbound" | "outbound";
export type WebhookStatus = "active" | "paused" | "failing";
export type DeliveryStatus = "delivered" | "failed" | "pending";
export type VaultKeyStatus = "active" | "revoked";
export type BrokerStatus = "connected" | "disconnected";
export type BrokerProvider = "oanda" | "mt5" | "binance" | "interactive_brokers";

export interface WebhookEndpoint {
  id: string;
  name: string;
  kind: WebhookKind;
  url: string;
  events: string[];
  status: WebhookStatus;
  secretPrefix: string;
  lastDeliveryAt: string | null;
}

export interface WebhookDelivery {
  id: string;
  endpointId: string;
  event: string;
  status: DeliveryStatus;
  statusCode: number | null;
  latencyMs: number | null;
  receivedAt: string;
  payloadPreview: string;
}

export interface VaultApiKey {
  id: string;
  name: string;
  prefix: string;
  permissions: string[];
  status: VaultKeyStatus;
  lastUsedAt: string | null;
  createdAt: string;
  plaintext?: string;
}

export interface VaultBroker {
  id: string;
  provider: BrokerProvider;
  label: string;
  accountMask: string;
  status: BrokerStatus;
  isDemo: boolean;
  lastSyncAt: string | null;
}

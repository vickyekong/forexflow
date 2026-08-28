# Velocity merge

Repository: [github.com/vickyekong/forexflow](https://github.com/vickyekong/forexflow)

This branch recreates the Velocity platform-operations layer for Trigga FX. Checkout of `main` did not include merge patches or prior agent artifacts, so the UI, routes, and this note were rebuilt against the current dashboard design system.

## What landed

Velocity is a client-side operations surface for two capabilities the backend already models:

| Surface | Route | Backend / schema mapping |
| --- | --- | --- |
| Webhooks | `/dashboard/webhooks` | `POST /api/v1/webhooks/tradingview`, `notification_channel = webhook` |
| Vault | `/dashboard/vault` | `api_keys`, `broker_accounts.credentials_encrypted`, audit action `api_key_create` |

Inbound TradingView URL is derived from `NEXT_PUBLIC_API_URL` via `API_BASE` (`/webhooks/tradingview`). Vault keys, broker links, webhook endpoints, and delivery history persist through `/vault` and `/webhooks` APIs. TradingView ingest creates a signal and attempts a risk-checked paper fill.

## File map

```
apps/web/src/components/velocity/
  index.ts
  types.ts
  primitives.tsx          # panel, metrics, status pill, copy/reveal field
  platform-views.tsx      # WebhooksPlatformView, VaultPlatformView

apps/web/src/app/dashboard/webhooks/page.tsx
apps/web/src/app/dashboard/vault/page.tsx
apps/web/src/components/layout/sidebar.tsx   # nav entries
docs/MERGE.md
```

## UI contract

- Uses existing tokens (`background`, `card`, `surface`, `lilac`, `purple`) and `GlassCard` / `Button`.
- Webhooks: inbound URL + signing secret, outbound CRUD (add / pause / remove), recent deliveries.
- Vault: mint API key (plaintext shown once), revoke, connect/disconnect broker cards. Prefixes are masked; live secrets are not persisted.

## Verify

```bash
cd apps/web
npm install
npm run build
```

Then open `/dashboard/webhooks` and `/dashboard/vault` from the sidebar (Webhook and Vault, above Settings).

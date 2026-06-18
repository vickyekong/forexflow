#!/usr/bin/env bash
# Provision Neon Postgres + Upstash Redis on Vercel and initialize the database.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "==> Linking Vercel project (if needed)"
npx vercel@latest link --yes

echo ""
echo "==> Step 1: Accept Marketplace terms (one-time, in browser)"
echo "    Neon:    https://vercel.com/vickyekongs-projects/~/integrations/accept-terms/neon?source=cli"
echo "    Upstash: https://vercel.com/vickyekongs-projects/~/integrations/accept-terms/upstash?source=cli"
echo ""
read -r -p "Press Enter after you have accepted both terms pages..."

echo "==> Step 2: Install Neon Postgres"
npx vercel@latest integration add neon --non-interactive -n forexflow-db -e production -e preview

echo "==> Step 3: Install Upstash Redis"
npx vercel@latest integration add upstash/upstash-kv --non-interactive -n forexflow-redis -e production -e preview

echo "==> Step 4: Pull env vars locally"
npx vercel@latest env pull .env.vercel --yes

echo "==> Step 5: Set APP_URL + JWT_SECRET on Vercel (if missing)"
JWT="$(openssl rand -hex 32)"
npx vercel@latest env add APP_URL production --value "https://forexflow-mu.vercel.app" --yes --force 2>/dev/null || true
npx vercel@latest env add APP_URL preview --value "https://forexflow-mu.vercel.app" --yes --force 2>/dev/null || true
npx vercel@latest env add JWT_SECRET production --value "$JWT" --yes --force --sensitive 2>/dev/null || true
npx vercel@latest env add JWT_SECRET preview --value "$JWT" --yes --force --sensitive 2>/dev/null || true

echo "==> Step 6: Initialize Neon schema"
set -a
# shellcheck disable=SC1091
source .env.vercel
set +a
cd services/api
python3 -m venv .venv 2>/dev/null || true
source .venv/bin/activate
pip install -q asyncpg
cd "$ROOT"
python3 scripts/init_neon_db.py

echo "==> Step 7: Redeploy production"
npx vercel@latest deploy --prod --yes

echo ""
echo "Done. Production: https://forexflow-mu.vercel.app"
echo "Add TELEGRAM_BOT_TOKEN and ALPHA_VANTAGE_API_KEY in Vercel env when ready."

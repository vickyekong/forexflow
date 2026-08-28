# Trigga FX — AI-Powered Forex Trading Platform

**GitHub:** [github.com/vickyekong/forexflow](https://github.com/vickyekong/forexflow)  
**Live:** [forexflow-mu.vercel.app](https://forexflow-mu.vercel.app)

Production-grade SaaS platform for AI trade signal generation on **forex and stocks**, with automated execution, backtesting, and real-time market analysis.

## Architecture

```
forexflow/
├── apps/
│   ├── web/                 # Next.js 15 dashboard (React, Tailwind, ShadCN)
│   └── ws-gateway/          # Node.js WebSocket gateway for live ticks
├── services/
│   ├── api/                 # Python FastAPI — REST, auth, trading, AI
│   └── ml-engine/           # TensorFlow/PyTorch model training & inference
├── packages/shared/         # Shared TypeScript types & constants
├── database/                # PostgreSQL schema & migrations
├── infrastructure/          # Docker, Kubernetes manifests
└── docs/                    # Architecture, API, deployment, roadmap
```

## Quick Start

```bash
# 1. Copy environment variables
cp .env.example .env

# 2. Start all services with Docker
docker compose up -d

# 3. Run database migrations
docker compose exec api alembic upgrade head

# 4. Access the platform
# Dashboard:  http://localhost:3000
# API docs:   http://localhost:8000/docs
# WebSocket:  ws://localhost:4000
```

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 15, React 19, TailwindCSS, Framer Motion, ShadCN UI |
| API | Python FastAPI, SQLAlchemy, Alembic |
| Real-time | Node.js WebSocket gateway, Redis pub/sub |
| AI/ML | TensorFlow, PyTorch, Scikit-learn, XGBoost |
| Database | PostgreSQL 16, Redis 7 |
| Payments | Stripe Checkout Sessions (subscriptions) |
| Deploy | Docker, Kubernetes, AWS/GCP |

## Documentation

- [Architecture](./docs/ARCHITECTURE.md)
- [API Reference](./docs/API.md)
- [Database Schema](./database/schema.sql)
- [Deployment Guide](./docs/DEPLOYMENT.md)
- [MVP Roadmap](./docs/MVP_ROADMAP.md)
- [Monetization Strategy](./docs/MONETIZATION.md)

## License

Proprietary — All rights reserved.

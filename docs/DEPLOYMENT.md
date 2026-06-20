# Trigga FX Deployment Guide

## Prerequisites

- Docker & Docker Compose v2+
- Node.js 20+ (local frontend dev)
- Python 3.12+ (local backend dev)
- PostgreSQL 16 (if running DB locally)
- Redis 7 (if running cache locally)

## Local Development (Docker)

```bash
# 1. Clone and configure
cd forexflow
cp .env.example .env
# Edit .env with your API keys

# 2. Start all services
docker compose up -d

# 3. Verify services
curl http://localhost:8000/health
# → {"status":"healthy","service":"forexflow-api","version":"1.0.0"}

# 4. Access
# Dashboard:  http://localhost:3000
# API Docs:   http://localhost:8000/docs
# WebSocket:  ws://localhost:4000
```

## Local Development (Individual Services)

### Backend API

```bash
cd services/api
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd apps/web
npm install
npm run dev
# → http://localhost:3000
```

### WebSocket Gateway

```bash
cd apps/ws-gateway
npm install
npm run dev
# → ws://localhost:4000
```

### ML Engine

```bash
cd services/ml-engine
pip install -r requirements.txt
python trainer.py
```

## Production Deployment (AWS)

### Architecture

```
Route 53 → CloudFront → ALB → ECS Fargate
                              ├── web (Next.js)
                              ├── api (FastAPI)
                              ├── ws-gateway (Node.js)
                              └── ml-engine (Python)
RDS PostgreSQL ← → ElastiCache Redis
S3 ← ML model artifacts
Secrets Manager ← API keys, broker credentials
```

### Steps

1. **Build and push Docker images**

```bash
aws ecr get-login-password | docker login --username AWS --password-stdin $ECR_URL

docker build -t forexflow-api services/api
docker tag forexflow-api:latest $ECR_URL/forexflow-api:latest
docker push $ECR_URL/forexflow-api:latest

# Repeat for web, ws-gateway, ml-engine
```

2. **Provision infrastructure**

```bash
# RDS PostgreSQL
aws rds create-db-instance \
  --db-instance-identifier forexflow-db \
  --engine postgres --engine-version 16 \
  --db-instance-class db.r6g.large \
  --allocated-storage 100

# ElastiCache Redis
aws elasticache create-cache-cluster \
  --cache-cluster-id forexflow-redis \
  --engine redis --cache-node-type cache.r6g.large
```

3. **Deploy to ECS**

Apply Kubernetes manifests from `infrastructure/kubernetes/` or use ECS task definitions.

4. **Configure environment**

Store secrets in AWS Secrets Manager:
- `JWT_SECRET`
- `STRIPE_SECRET_KEY`
- `OANDA_API_KEY`
- `DATABASE_URL`

5. **Run database migration**

```bash
psql $DATABASE_URL -f database/schema.sql
```

6. **Configure Stripe webhooks**

Point webhook URL to: `https://api.forexflow.io/api/v1/billing/webhook`

## Production Deployment (GCP)

Similar architecture using:
- Cloud Run (API, Web, WS)
- Cloud SQL (PostgreSQL)
- Memorystore (Redis)
- Cloud Storage (ML models)
- Secret Manager

## Kubernetes Manifests

Located in `infrastructure/kubernetes/`:

- `namespace.yaml` — forexflow namespace
- `api-deployment.yaml` — FastAPI with HPA (2-10 replicas)
- `web-deployment.yaml` — Next.js frontend
- `ws-deployment.yaml` — WebSocket gateway
- `postgres-statefulset.yaml` — PostgreSQL (or use managed)
- `redis-deployment.yaml` — Redis cache
- `ingress.yaml` — NGINX ingress with TLS

## Monitoring

Recommended stack:
- **Metrics:** Prometheus + Grafana
- **Logs:** ELK or CloudWatch
- **APM:** Datadog or New Relic
- **Alerts:** PagerDuty for emergency shutdown triggers

Key metrics to monitor:
- Signal generation latency (target: <500ms)
- WebSocket connection count
- Trade execution success rate
- Daily drawdown per user
- API error rate (target: <0.1%)

## SSL/TLS

Use Let's Encrypt via cert-manager (K8s) or AWS ACM (ALB).

## Backup Strategy

- PostgreSQL: Daily automated snapshots, 30-day retention
- Redis: AOF persistence enabled
- ML Models: Versioned in S3 with lifecycle policies

# Production Deployment & Infra Guide

## Infrastructure Topology
- **Frontend**: Vercel / Cloudflare Pages / Static Nginx build container.
- **Backend**: AWS ECS / Render / Railway / Fly.io running FastAPI via Uvicorn (Gunicorn workers).
- **Database**: Managed PostgreSQL 15+ with `pgvector` extension enabled.
- **Redis**: Managed Redis 7+ instance for session state, rate limits, and Celery message broker.

# Local Development Guide

## Prerequisites
- Node.js 18+
- Python 3.11+
- Docker & Docker Compose

## Quick Start
```bash
# 1. Environment Setup
cp .env.example .env

# 2. Run with Docker Compose
docker compose up --build

# Or run separately:
# Backend:
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Frontend:
cd frontend
npm install
npm run dev
```

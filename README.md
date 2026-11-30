# AI Life & Career Navigator

> **"Understand your potential. Discover your path. Build your future."**

AI Life & Career Navigator is an AI-powered career intelligence platform. It features personalized career path finding, ATS resume parsing, skill gap analysis, adaptive learning roadmaps with interactive mind maps, real-time job matching, an orchestrated multi-agent AI command center, and a photorealistic reactive live human interviewer studio.

---

## 🌟 Key Features

1. **Career DNA Profile & Onboarding**: Multi-step onboarding flow building a complete 360-degree career profile.
2. **Resume Intelligence**: Multi-category ATS compatibility rating, project analysis, and actionable bullet-point rewriting.
3. **Hybrid Recommendation Engine**: AI-assisted role matching combining skills, goals, education, and live market trends.
4. **Interactive Skill Gap Analyzer**: Target role gap matrix highlighting missing, weak, and strong skills with actionable readiness scoring.
5. **Personalized Learning Roadmaps & Mind Maps**: Phase-by-phase learning paths and 6-branch visual mind maps with curated documentation, video tutorials, and lab resources.
6. **Smart Job Provider Engine**: Integrated job matching engine supporting live normalized job feeds and skill match scoring.
7. **Orchestrated Multi-Agent AI System**: Specialized domain agents working under a central intent orchestrator.
8. **Live Human AI Interviewer Studio**: Photorealistic human interviewer studio with natural blinking, voice-synchronized facial articulation, attentive listening nods, real-time speech recognition (STT), live webcam feed, and dynamic technical scoring.
9. **Admin & Observability Command Center**: Token telemetry, execution tracing, latency metrics, and system analytics.

---

## 📁 Project Structure

```
├── backend/
│   ├── app/
│   │   ├── agents/          # Domain agents & intent orchestrator
│   │   ├── ai/tools/        # Agent tool definitions & registry
│   │   ├── api/v1/          # FastAPI REST endpoints
│   │   ├── core/            # Config, MongoDB manager, security, persistent store
│   │   ├── data/            # Runtime JSON persistence & job caches
│   │   ├── integrations/    # LLM (Gemini, Llama 3) & Job providers
│   │   ├── microservices/   # Split Auth, Career, AI ASGI services
│   │   ├── models/          # MongoDB document schemas
│   │   ├── schemas/         # Pydantic request/response contracts
│   │   └── services/        # Business logic & Mind Map generation
│   ├── tests/               # Backend API & service test suite
│   ├── requirements.txt
│   └── run_microservices.py
├── frontend/
│   ├── public/avatars/      # Photorealistic live human studio assets
│   ├── src/
│   │   ├── app/             # Router & protected layout shell
│   │   ├── components/      # Interview studio, layout & reusable UI
│   │   ├── lib/             # API client
│   │   ├── pages/           # Application route views
│   │   └── store/           # Zustand state stores
│   ├── jsconfig.json
│   ├── package.json
│   └── vite.config.js
├── docker/nginx/            # Load balancer configuration
├── docs/                    # Architecture & engineering specs
└── docker-compose.yml       # Full containerized orchestration
```

---

## Getting Started

### Option 1: Docker Compose (Recommended)

```bash
docker compose up --build
```
Access the application at `http://localhost:3000` and API docs at `http://localhost:8000/docs`.

### Option 2: Manual Setup

#### Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

#### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

---

## 🛠️ Architecture & Documentation
For deep-dive architectural specifications, refer to:
- [`docs/architecture.md`](docs/architecture.md)
- [`docs/api.md`](docs/api.md)
- [`docs/database.md`](docs/database.md)
- [`docs/agents.md`](docs/agents.md)
- [`docs/rag.md`](docs/rag.md)
- [`docs/interview-system.md`](docs/interview-system.md)

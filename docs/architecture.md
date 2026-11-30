# AI Life & Career Navigator — System Architecture Document

## Overview
AI Life & Career Navigator is a full-stack AI career intelligence web application that provides personalized career intelligence for students and early-career professionals.

The application features:
- **Frontend**: React 18, JavaScript (JSX), Vite, Tailwind CSS, Framer Motion, Web Speech Recognition & Synthesis for Live Human AI Interviewing, TanStack Query, Zustand.
- **Backend**: FastAPI (Python 3.11+), Motor AsyncIO MongoDB Driver, Pydantic v2, Redis, Resilient JSON fallback persistence.
- **AI Engine**: Multi-Agent System (Orchestrator + Domain Agents), Tool Registry, LLM Provider Abstraction (Gemini & Llama 3).
- **Load Balancer & Microservices**: High-availability Nginx Layer 7 Load Balancer with `least_conn` routing, DDoS rate-limiting, and independent horizontal scaling across Auth, Career, and AI microservice clusters.

---

## Load Balancer & Microservices Topology

```
                       +----------------------------------------+
                       |   Nginx Load Balancer (Port 80/8000)   |
                       |  Rate Limiting, Gzip, SSL, Keepalive   |
                       +-------------------+--------------------+
                                           |
        +----------------------------------+----------------------------------+
        |                                  |                                  |
        v                                  v                                  v
+-----------------------+      +-----------------------+      +-----------------------+
|  Auth Microservice    |      |  Career Microservice   |      |   AI Microservice     |
|     (Port 8001)       |      |     (Port 8002)       |      |     (Port 8003)       |
| 2 Replicas (HA / LB)  |      | 2 Replicas (HA / LB)  |      | 2 Replicas (HA / LB)  |
| - /api/v1/auth        |      | - /api/v1/profile     |      | - /api/v1/ai          |
| - /api/v1/users       |      | - /api/v1/careers     |      | - /api/v1/resume      |
| - /api/v1/admin       |      | - /api/v1/skills      |      | - /api/v1/interviews  |
|                       |      | - /api/v1/jobs        |      | (180s Read Timeout)   |
|                       |      | - /api/v1/roadmap     |      |                       |
+-----------+-----------+      +-----------+-----------+      +-----------+-----------+
            |                              |                              |
            +------------------------------+------------------------------+
                                           |
                               +-----------v-----------+
                               | mongodb(pgvector) |
                               |   + Redis Cluster     |
                               +-----------------------+
```

---

## High-Level Architecture Diagram

```
                              +-------------------------+
                              |   CDN / Reverse Proxy   |
                              +------------+------------+
                                           |
                              +------------v------------+
                              |     React 18 Frontend   |
                              | (Vite + Live Human UI)  |
                              +------------+------------+
                                           | HTTP / WS
                              +------------v------------+
                              |     FastAPI Gateway     |
                              | (Auth, CORS, RateLimit) |
                              +------------+------------+
                                           |
               +---------------------------+---------------------------+
               |                           |                           |
    +----------v----------+     +----------v----------+     +----------v----------+
    | Router / Controllers|     | Orchestrator Agent  |     | Background Workers  |
    +----------+----------+     +----------+----------+     |   (Celery / Redis)  |
               |                           |                +----------+----------+
    +----------v----------+     +----------v----------+                |
    |  Domain Services    |     | Multi-Agent Suite   |                |
    +----------+----------+     | (Profile, Resume,   |                |
               |                |  Career, Skill, Job,|                |
    +----------v----------+     |  Learning, Interview)|               |
    |    Repositories     |     +----------+----------+                |
    +----------+----------+                |                           |
               |                +----------v----------+                |
               |                |    Tool Registry    |                |
               |                +----------+----------+                |
               +---------------------------+---------------------------+
                                           |
               +---------------------------+---------------------------+
               |                           |                           |
    +----------v----------+     +----------v----------+     +----------v----------+
    | PostgreSQL DB       |     | Redis Cache &       |     | External Providers  |
    |  + pgvector Store   |     | Agent Task State    |     | (LLM, STT/TTS, Jobs)|
    +---------------------+     +---------------------+     +---------------------+
```

---

## Key Subsystems

### 1. Multi-Agent AI System
- **Orchestrator Agent**: Analyzes user intent, determines execution DAG, delegates to domain agents, and synthesizes structured JSON output.
- **Profile Agent**: Maintains user career state, education, experience, and target preferences.
- **Resume Agent**: Extracts structured entity data from uploaded resumes and calculates ATS scores.
- **Career Agent**: Combines user profile, market data, and hybrid ML recommendation logic to rank careers.
- **Skill Gap Agent**: Computes granular skill gaps against industry-standard role requirements.
- **Job Agent**: Interacts with job providers, normalizes job data, and runs match scoring algorithms.
- **Learning Agent**: Generates phase-based adaptive learning roadmaps with curated resources.
- **Interview Agent**: Generates dynamic adaptive interview questions and evaluates candidate responses.
- **Market Agent**: Analyzes job market demand, salary benchmarks, and emerging tech trends.
- **Resume Improvement Agent**: Provides targeted bullet-point rewrites and action verb enhancements.

### 2. Live Human AI Interviewer System
- Built with photorealistic multi-expression video framing, Framer Motion organic micro-motion physics, and browser Web Speech STT/TTS APIs.
- Syncs lip articulation frames, natural eyelid blinking, attentive listening nods, and live subtitle captions across state transitions: `IDLE`, `LISTENING`, `THINKING`, `SPEAKING`, `EVALUATING`.

### 3. Storage & Search
- **MongoDB (Motor AsyncIO)**: Document storage for users, profiles, resumes, mind maps, interviews, and job feeds with resilient local JSON fallback.
- **Redis**: Session storage, rate limiting, and caching.

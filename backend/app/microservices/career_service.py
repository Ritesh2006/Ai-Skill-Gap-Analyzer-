import os
import uvicorn
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.v1 import profile, careers, skills, jobs, roadmap
from app.core.database import init_mongo_db, close_mongo_db


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await init_mongo_db()
    yield
    await close_mongo_db()


app = FastAPI(
    title=f"{settings.PROJECT_NAME} - Career & Skills Microservice",
    version=settings.VERSION,
    openapi_url="/api/v1/career/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(profile.router, prefix=settings.API_V1_STR)
app.include_router(careers.router, prefix=settings.API_V1_STR)
app.include_router(skills.router, prefix=settings.API_V1_STR)
app.include_router(jobs.router, prefix=settings.API_V1_STR)
app.include_router(roadmap.router, prefix=settings.API_V1_STR)


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "career-service",
        "version": settings.VERSION,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/")
async def root():
    return {
        "success": True,
        "service": "Career & Skills Intelligence Microservice",
        "version": settings.VERSION,
        "endpoints": [
            f"{settings.API_V1_STR}/profile",
            f"{settings.API_V1_STR}/careers",
            f"{settings.API_V1_STR}/skills",
            f"{settings.API_V1_STR}/jobs",
            f"{settings.API_V1_STR}/roadmap",
        ],
    }


if __name__ == "__main__":
    port = int(os.getenv("PORT", settings.CAREER_SERVICE_PORT))
    uvicorn.run("app.microservices.career_service:app", host="0.0.0.0", port=port, reload=False)

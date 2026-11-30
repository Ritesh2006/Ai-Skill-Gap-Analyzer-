import os
import uvicorn
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.v1 import auth, users, admin
from app.core.database import init_mongo_db, close_mongo_db


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await init_mongo_db()
    yield
    await close_mongo_db()


app = FastAPI(
    title=f"{settings.PROJECT_NAME} - Auth & Identity Microservice",
    version=settings.VERSION,
    openapi_url="/api/v1/auth/openapi.json",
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

app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(users.router, prefix=settings.API_V1_STR)
app.include_router(admin.router, prefix=settings.API_V1_STR)


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "auth-service",
        "version": settings.VERSION,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/")
async def root():
    return {
        "success": True,
        "service": "Auth & Identity Microservice",
        "version": settings.VERSION,
        "endpoints": [
            f"{settings.API_V1_STR}/auth",
            f"{settings.API_V1_STR}/users",
            f"{settings.API_V1_STR}/admin",
        ],
    }


if __name__ == "__main__":
    port = int(os.getenv("PORT", settings.AUTH_SERVICE_PORT))
    uvicorn.run("app.microservices.auth_service:app", host="0.0.0.0", port=port, reload=False)

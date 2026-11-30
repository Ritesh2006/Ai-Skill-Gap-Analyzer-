from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.v1.router import api_router
from app.core.database import init_mongo_db, close_mongo_db, mongo_manager, should_attempt_init


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await init_mongo_db()
    yield
    await close_mongo_db()


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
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


@app.middleware("http")
async def ensure_database_initialized(request: Request, call_next):
    # Serverless runtimes (e.g., Vercel) may invoke ASGI without startup lifespan.
    if should_attempt_init():
        await init_mongo_db()
    return await call_next(request)


app.include_router(api_router, prefix=settings.API_V1_STR)


@app.get("/")
async def root():
    return {
        "success": True,
        "message": "AI Life & Career Navigator API is online.",
        "docs": "/docs",
        "version": settings.VERSION,
    }


@app.get("/api/health")
@app.get(f"{settings.API_V1_STR}/health")
async def health():
    return {
        "success": True,
        "status": "healthy",
        "version": settings.VERSION,
        "database_engine": "MongoDB Async Engine" if mongo_manager.is_connected else "Persistent Local Storage",
        "database_name": settings.MONGODB_DB_NAME,
        "mongodb_connected": mongo_manager.is_connected,
        "mongodb_status": mongo_manager.last_status,
        "llm_configured": {
            "gemini": bool((settings.GEMINI_API_KEY or "").strip()),
            "llama": bool((settings.LLAMA_API_KEY or "").strip()),
        },
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)

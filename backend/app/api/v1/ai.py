from typing import Optional
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel
from app.schemas.ai import AICommandRequest, AICommandResponse
from app.schemas.common import StandardResponse
from app.agents.orchestrator.orchestrator import orchestrator
from app.core.config import settings

router = APIRouter(prefix="/ai", tags=["AI Multi-Agent System"])


class AIConfigUpdateRequest(BaseModel):
    llm_provider: Optional[str] = None
    llama_api_key: Optional[str] = None
    llama_base_url: Optional[str] = None
    llama_model: Optional[str] = None
    gemini_api_key: Optional[str] = None


def _mask_key(key: str) -> str:
    k = (key or "").strip()
    if len(k) <= 8:
        return "Not set"
    return f"{k[:4]}...{k[-4:]}"


@router.get("/config", response_model=StandardResponse[dict])
async def get_ai_config():
    return StandardResponse(
        data={
            "llm_provider": settings.LLM_PROVIDER,
            "llama_model": settings.LLAMA_MODEL,
            "llama_base_url": settings.LLAMA_BASE_URL,
            "llama_key_configured": bool(settings.LLAMA_API_KEY and "your_" not in settings.LLAMA_API_KEY),
            "llama_key_preview": _mask_key(settings.LLAMA_API_KEY),
            "gemini_key_configured": bool(settings.GEMINI_API_KEY and "your_" not in settings.GEMINI_API_KEY),
            "gemini_key_preview": _mask_key(settings.GEMINI_API_KEY),
        }
    )


@router.post("/config", response_model=StandardResponse[dict])
async def update_ai_config(payload: AIConfigUpdateRequest):
    if payload.llm_provider:
        settings.LLM_PROVIDER = payload.llm_provider.strip()
    if payload.llama_api_key is not None and payload.llama_api_key.strip():
        settings.LLAMA_API_KEY = payload.llama_api_key.strip()
        orchestrator.llama_provider.api_key = settings.LLAMA_API_KEY
    if payload.llama_base_url is not None and payload.llama_base_url.strip():
        settings.LLAMA_BASE_URL = payload.llama_base_url.strip().rstrip("/")
        orchestrator.llama_provider.base_url = settings.LLAMA_BASE_URL
    if payload.llama_model is not None and payload.llama_model.strip():
        settings.LLAMA_MODEL = payload.llama_model.strip()
        orchestrator.llama_provider.model = settings.LLAMA_MODEL
    if payload.gemini_api_key is not None and payload.gemini_api_key.strip():
        settings.GEMINI_API_KEY = payload.gemini_api_key.strip()
        orchestrator.llama_provider.gemini_fallback.api_key = settings.GEMINI_API_KEY

    return StandardResponse(
        data={
            "llm_provider": settings.LLM_PROVIDER,
            "llama_model": settings.LLAMA_MODEL,
            "llama_base_url": settings.LLAMA_BASE_URL,
            "llama_key_preview": _mask_key(settings.LLAMA_API_KEY),
            "gemini_key_preview": _mask_key(settings.GEMINI_API_KEY),
        },
        message="Live AI engine configuration updated.",
    )


@router.post("/command", response_model=StandardResponse[AICommandResponse])
async def run_ai_command(payload: AICommandRequest):
    user_context = payload.context or {}
    try:
        result = await orchestrator.execute(payload.prompt, user_context)
        return StandardResponse(data=AICommandResponse(**result))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Live AI command engine failed: {exc}",
        )

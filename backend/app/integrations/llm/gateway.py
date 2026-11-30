import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional, Tuple
from app.integrations.llm.gemini_provider import GeminiFreeProvider
from app.integrations.llm.llama_provider import Llama3Provider
from app.core.persistent_store import storage
from app.core.database import get_database


async def _log_trace(
    agent_name: str,
    task: str,
    user_label: str,
    status: str,
    meta: Dict[str, Any],
) -> None:
    latency = meta.get("latency_ms", 0)
    tokens = meta.get("tokens", 0)
    trace = {
        "id": f"tr-{uuid.uuid4().hex[:8]}",
        "agentName": agent_name,
        "provider": meta.get("provider", "AI Engine"),
        "model": meta.get("model", ""),
        "user": user_label or "Candidate",
        "task": task,
        "status": status,
        "latency_ms": latency,
        "latency": f"{latency}ms",
        "tokens_count": tokens,
        "tokens": f"{tokens} tokens" if tokens else "stream",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    storage.record_trace(trace)
    try:
        db = get_database()
        if db is not None:
            await db.agent_traces.insert_one(dict(trace))
    except Exception:
        pass


async def run_live_json_task(
    agent_name: str,
    task_label: str,
    prompt: str,
    system_prompt: Optional[str] = None,
    preferred_provider: str = "auto",
    temperature: float = 0.6,
    user_label: str = "Candidate",
) -> Tuple[Any, Dict[str, Any]]:
    """
    Executes a live structured JSON generation task via Llama 3 or Google Gemini API
    and persists real execution telemetry.
    """
    pref = (preferred_provider or "auto").lower().strip()

    if pref in ("gemini", "google"):
        provider = GeminiFreeProvider()
    else:
        # "auto" and "llama3" try Llama 3 / Ollama first, then Google Gemini seamlessly
        provider = Llama3Provider()

    try:
        data = await provider.generate_json(
            prompt=prompt,
            system_prompt=system_prompt,
            temperature=temperature,
        )
        meta = dict(provider.last_metadata or {})
        await _log_trace(agent_name, task_label, user_label, "SUCCESS", meta)
        return data, meta
    except Exception as exc:
        await _log_trace(
            agent_name,
            f"{task_label} ({type(exc).__name__})",
            user_label,
            "ERROR",
            provider.last_metadata or {"latency_ms": 0, "tokens": 0},
        )
        raise

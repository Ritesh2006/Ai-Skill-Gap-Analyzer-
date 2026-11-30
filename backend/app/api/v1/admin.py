from fastapi import APIRouter
from typing import Dict, Any
from app.schemas.common import StandardResponse
from app.core.database import get_database
from app.core.persistent_store import storage

router = APIRouter(prefix="/admin", tags=["Admin Dashboard"])


@router.get("/analytics", response_model=StandardResponse[Dict[str, Any]])
async def get_admin_analytics():
    active_users = len(storage.get_all_users())
    total_resumes = len(storage.data.get("resumes", {}))
    interviews_conducted = storage.count_interviews()
    traces = storage.get_traces(50)
    db_status = "Persistent Local Storage"

    try:
        db = get_database()
        if db is not None:
            db_status = "MongoDB Async Engine"
            active_users = max(active_users, await db.users.count_documents({}))
            total_resumes = max(total_resumes, await db.resumes.count_documents({}))
            interviews_conducted = max(interviews_conducted, await db.interviews.count_documents({}))
            cursor = db.agent_traces.find({}).sort("_id", -1).limit(50)
            db_traces = await cursor.to_list(length=50)
            if db_traces:
                for t in db_traces:
                    t.pop("_id", None)
                traces = db_traces
    except Exception as e:
        print(f"[admin.analytics] MongoDB notice: {e}")

    total_invocations = len(traces)
    latencies = [int(t.get("latency_ms", 0)) for t in traces if t.get("latency_ms")]
    avg_latency_ms = round(sum(latencies) / len(latencies)) if latencies else 0
    total_tokens = sum(int(t.get("tokens_count", 0)) for t in traces)
    failed = sum(1 for t in traces if t.get("status") != "SUCCESS")
    failure_rate = f"{round((failed / total_invocations) * 100, 1)}%" if total_invocations else "0.0%"

    data = {
        "active_users": active_users,
        "total_resumes_parsed": total_resumes,
        "interviews_conducted": interviews_conducted,
        "ai_agent_invocations": total_invocations,
        "avg_latency_ms": avg_latency_ms,
        "total_tokens": total_tokens,
        "agent_failure_rate": failure_rate,
        "system_health": "Operational",
        "database_engine": db_status,
        "recent_traces": traces,
    }
    return StandardResponse(data=data)

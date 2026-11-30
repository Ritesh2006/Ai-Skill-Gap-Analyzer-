import uuid
from typing import List, Optional
from fastapi import APIRouter, Header, HTTPException, Query, status
from app.schemas.career import CareerRecommendationItem
from app.schemas.common import StandardResponse
from app.core.database import get_database
from app.core.security import decode_token
from app.core.persistent_store import storage
from app.integrations.llm.gateway import run_live_json_task

router = APIRouter(prefix="/careers", tags=["Careers Engine"])


def _resolve_user_context(authorization: Optional[str]) -> tuple:
    user_key = "default_user"
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1]
        decoded = decode_token(token)
        sub = decoded.get("sub")
        if sub:
            user_key = str(sub).lower().strip()

    profile = storage.get_profile_by_email(user_key) or {}
    return user_key, profile


@router.get("/recommendations", response_model=StandardResponse[List[CareerRecommendationItem]])
async def get_recommendations(
    target_role: Optional[str] = Query(None),
    refresh: bool = Query(False),
    authorization: Optional[str] = Header(None),
):
    user_key, profile = _resolve_user_context(authorization)
    resolved_role = (target_role or profile.get("target_role") or "Software Engineer").strip()
    skills = profile.get("current_skills") or []
    exp_level = profile.get("experience_level") or "Mid-Level"
    interests = profile.get("interests") or []
    cache_key = f"{user_key}::{resolved_role}::{','.join(sorted(skills))}"

    if not refresh:
        cached = storage.get_careers(cache_key)
        if cached:
            return StandardResponse(data=[CareerRecommendationItem(**r) for r in cached])

    prompt = f"""
Analyze this candidate profile and generate 6 personalized, realistic high-growth career role recommendations using current industry hiring benchmarks:
- Target Direction: {resolved_role}
- Current Verified Skills: {', '.join(skills) if skills else 'None explicitly entered yet'}
- Experience Level: {exp_level}
- Interests: {', '.join(interests) if interests else 'Technology & Engineering'}

For each role, return realistic salary ranges (`avg_salary`), market demand, actual overlapping `current_skills`, true missing `skill_gaps`, required skills, difficulty, realistic learning time, and calibrated `match_percentage` (0-100).
Output strictly this JSON schema:
{{
  "recommendations": [
    {{
      "id": "car-1",
      "title": "Exact Job Title",
      "match_percentage": 89.0,
      "why_this_career": "Concise 2-sentence personalized rationale referencing candidate profile.",
      "required_skills": ["Skill 1", "Skill 2", "Skill 3", "Skill 4", "Skill 5"],
      "current_skills": ["Matching skill"],
      "skill_gaps": ["Missing Skill 1", "Missing Skill 2"],
      "difficulty": "Medium",
      "learning_time": "8 weeks",
      "avg_salary": "$135,000 / yr",
      "market_demand": "Very High"
    }}
  ]
}}
"""
    try:
        raw, meta = await run_live_json_task(
            agent_name="Career Recommendation AI Agent",
            task_label=f"Synthesized personalized career tracks for '{resolved_role}'",
            prompt=prompt,
            system_prompt=f"Career Intelligence Engine ({resolved_role})",
            temperature=0.6,
            user_label=user_key,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Live AI career recommendation engine unavailable: {exc}",
        )

    recs_raw = raw.get("recommendations", []) if isinstance(raw, dict) else raw
    if not isinstance(recs_raw, list) or not recs_raw:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI engine returned invalid career recommendations payload.",
        )

    formatted: List[dict] = []
    for idx, r in enumerate(recs_raw[:9]):
        if not isinstance(r, dict) or not r.get("title"):
            continue
        formatted.append({
            "id": str(r.get("id") or f"car-{uuid.uuid4().hex[:6]}"),
            "title": str(r["title"]).strip(),
            "match_percentage": max(0.0, min(100.0, float(r.get("match_percentage", 78.0)))),
            "why_this_career": str(r.get("why_this_career", "")).strip(),
            "required_skills": [str(s) for s in (r.get("required_skills") or [])],
            "current_skills": [str(s) for s in (r.get("current_skills") or [])],
            "skill_gaps": [str(s) for s in (r.get("skill_gaps") or [])],
            "difficulty": str(r.get("difficulty", "Medium")),
            "learning_time": str(r.get("learning_time", "8 weeks")),
            "avg_salary": str(r.get("avg_salary", "Market Competitive")),
            "market_demand": str(r.get("market_demand", "High")),
        })

    storage.save_careers(cache_key, formatted)
    try:
        db = get_database()
        if db is not None:
            await db.career_recommendations.update_one(
                {"cache_key": cache_key},
                {"$set": {"cache_key": cache_key, "recommendations": formatted}},
                upsert=True,
            )
    except Exception:
        pass

    return StandardResponse(
        data=[CareerRecommendationItem(**r) for r in formatted],
        message=f"Generated {len(formatted)} career matches via {meta.get('provider', 'AI Engine')}.",
    )

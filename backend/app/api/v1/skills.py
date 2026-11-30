from typing import Optional, List
from fastapi import APIRouter, Header, HTTPException, Query, status
from app.schemas.career import SkillGapResponse, SkillRequirementItem
from app.schemas.common import StandardResponse
from app.core.security import decode_token
from app.core.persistent_store import storage
from app.core.database import get_database
from app.integrations.llm.gateway import run_live_json_task

router = APIRouter(prefix="/skills", tags=["Skills & Gap Analysis"])


@router.get("/gap-analysis", response_model=StandardResponse[SkillGapResponse])
async def get_skill_gap(
    target_role: str = Query("Machine Learning Engineer"),
    refresh: bool = Query(False),
    authorization: Optional[str] = Header(None),
):
    user_key = "default_user"
    if authorization and authorization.startswith("Bearer "):
        decoded = decode_token(authorization.split(" ", 1)[1])
        if decoded.get("sub"):
            user_key = str(decoded["sub"]).lower().strip()

    profile = storage.get_profile_by_email(user_key) or {}
    resume = storage.get_resume(user_key) or {}
    combined_skills: List[str] = list(
        dict.fromkeys([*(profile.get("current_skills") or []), *(resume.get("parsed_skills") or [])])
    )
    exp_level = profile.get("experience_level") or "Mid-Level"
    cache_key = f"{user_key}::{target_role.strip()}::{','.join(sorted(combined_skills))}"

    if not refresh:
        cached = storage.get_skill_gap(cache_key)
        if cached:
            return StandardResponse(data=SkillGapResponse(**cached))

    prompt = f"""
Perform an authentic Skill Gap Matrix audit comparing this candidate against live industry expectations for "{target_role}" ({exp_level}):
- Candidate Current Skills: {', '.join(combined_skills) if combined_skills else 'No explicit technical skills verified yet'}

Assess 7 concrete, industry-essential technical skills for "{target_role}" on a 1-5 proficiency scale (`required_level` vs candidate's realistic `current_level` and `gap = max(0, required - current)`).
Categorize skills accurately into `strong_skills`, `weak_skills`, and `missing_skills`, and compute realistic `current_readiness` (0-100) and `gap_score = 100 - current_readiness`.

Output strictly this JSON schema:
{{
  "target_role": "{target_role}",
  "current_readiness": 68.0,
  "target_readiness": 100.0,
  "gap_score": 32.0,
  "strong_skills": ["Skill A", "Skill B"],
  "weak_skills": ["Skill C", "Skill D"],
  "missing_skills": ["Skill E", "Skill F"],
  "detailed_requirements": [
    {{"skill": "Skill Name", "required_level": 5, "current_level": 3, "gap": 2}}
  ]
}}
"""
    try:
        raw, meta = await run_live_json_task(
            agent_name="Skill Gap Matrix Agent",
            task_label=f"Computed live skill gap matrix for '{target_role}'",
            prompt=prompt,
            system_prompt=f"Technical Skills Benchmarking ({target_role})",
            temperature=0.35,
            user_label=user_key,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Live AI skill gap analysis unavailable: {exc}",
        )

    if not isinstance(raw, dict):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI engine returned invalid skill gap payload.",
        )

    reqs = []
    for item in raw.get("detailed_requirements") or []:
        if not isinstance(item, dict) or not item.get("skill"):
            continue
        req_lv = max(1, min(5, int(item.get("required_level", 4))))
        cur_lv = max(0, min(5, int(item.get("current_level", 1))))
        reqs.append(
            SkillRequirementItem(
                skill=str(item["skill"]).strip(),
                required_level=req_lv,
                current_level=cur_lv,
                gap=max(0, req_lv - cur_lv),
            ).dict()
        )

    readiness = max(0.0, min(100.0, round(float(raw.get("current_readiness", 60.0)), 1)))
    sg_payload = {
        "target_role": target_role,
        "current_readiness": readiness,
        "target_readiness": 100.0,
        "gap_score": round(100.0 - readiness, 1),
        "missing_skills": [str(s) for s in (raw.get("missing_skills") or [])],
        "weak_skills": [str(s) for s in (raw.get("weak_skills") or [])],
        "strong_skills": [str(s) for s in (raw.get("strong_skills") or [])],
        "detailed_requirements": reqs,
    }

    storage.save_skill_gap(cache_key, sg_payload)
    try:
        db = get_database()
        if db is not None:
            await db.skill_gaps.update_one(
                {"cache_key": cache_key},
                {"$set": {"cache_key": cache_key, **sg_payload}},
                upsert=True,
            )
    except Exception:
        pass

    return StandardResponse(
        data=SkillGapResponse(**sg_payload),
        message=f"Skill gap calibrated via {meta.get('provider', 'AI Engine')}.",
    )

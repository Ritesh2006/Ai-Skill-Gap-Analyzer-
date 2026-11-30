from fastapi import APIRouter, Header, Query
from typing import List, Optional
from app.schemas.job import JobItem
from app.schemas.common import StandardResponse
from app.integrations.jobs.adzuna_provider import AdzunaJobProvider
from app.core.security import decode_token
from app.core.database import get_database

router = APIRouter(prefix="/jobs", tags=["Jobs Engine"])

@router.get("", response_model=StandardResponse[List[JobItem]])
async def search_jobs(
    query: Optional[str] = Query(None, description="Search keyword, role, skill, or company"),
    category: Optional[str] = Query("All", description="Job Category: Full Stack, Frontend, Backend, Data & AI, Cloud & DevOps, Cybersecurity, Mobile, Product & Design, QA & Testing"),
    location: Optional[str] = Query("All", description="Location filter: Remote, US, Europe, Asia, Hybrid"),
    experience: Optional[str] = Query("All", description="Experience level: Entry-Level, Mid-Level, Senior / Lead"),
    authorization: Optional[str] = Header(None)
):
    user_skills = []
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ")[1]
        decoded = decode_token(token)
        email = decoded.get("sub")
        if email:
            try:
                db = get_database()
                if db is not None:
                    profile = await db.user_profiles.find_one({"user_email": email})
                    if profile and "current_skills" in profile:
                        user_skills = profile["current_skills"]
            except Exception as e:
                print(f"[jobs.search] Notice: {e}")

    provider = AdzunaJobProvider()
    raw_jobs = await provider.search_jobs(
        query=query,
        category=category,
        location=location,
        experience=experience,
        user_skills=user_skills
    )

    formatted = [JobItem(**j) for j in raw_jobs]
    return StandardResponse(data=formatted)

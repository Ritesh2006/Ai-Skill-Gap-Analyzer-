from fastapi import APIRouter, Header, Depends
from typing import Optional, List, Dict, Any
from app.schemas.profile import OnboardingSubmitRequest, CareerDNAResponse, FullProfileResponse
from app.schemas.common import StandardResponse
from app.core.database import get_database
from app.core.security import decode_token
from app.core.persistent_store import storage

router = APIRouter(prefix="/profile", tags=["Profile & Onboarding"])

# In-memory storage for resilient fast lookup
_fallback_profiles: dict = {}
_fallback_dna: dict = {}

def calculate_dynamic_career_dna(payload: OnboardingSubmitRequest) -> dict:
    target_role = payload.target_role or payload.career_goal or "Software Engineer"
    exp_level = payload.experience_level or "Intermediate"

    # User provided skills
    raw_skills = payload.current_skills or []
    user_skills = [s.strip() for s in raw_skills if s and s.strip()]
    if not user_skills:
        user_skills = ["Problem Solving", "Software Development", "Analytical Thinking"]

    strengths = user_skills[:5]

    # Benchmark requirements and gaps per domain
    role_lower = target_role.lower()
    if any(k in role_lower for k in ["data science", "data scientist", "analytics"]):
        domain_benchmarks = ["Inferential Statistics", "Data Warehousing", "Dimensional Modeling", "Exploratory Data Analysis", "Tableau & Looker"]
        rec_roles = [target_role, "Senior Data Scientist", "Data Analytics Lead", "Machine Learning Specialist"]
    elif any(k in role_lower for k in ["machine learning", "ml", "ai", "artificial intelligence", "deep learning"]):
        domain_benchmarks = ["MLOps & CI/CD Pipelines", "Model Serving & Low Latency Inference", "Vector Databases", "Distributed Model Training"]
        rec_roles = [target_role, "AI Systems Architect", "MLOps Engineer", "Data Scientist"]
    elif any(k in role_lower for k in ["frontend", "ui", "ux", "web"]):
        domain_benchmarks = ["State Architecture & Hydration", "Web Performance Optimization", "Accessibility & WCAG", "Micro-Frontends"]
        rec_roles = [target_role, "Senior Frontend Engineer", "UI Architect", "Full Stack Developer"]
    elif any(k in role_lower for k in ["full stack", "fullstack"]):
        domain_benchmarks = ["Microservice System Design", "High-Scale Database Indexing", "Distributed Caching (Redis)", "Docker & Kubernetes Deployment"]
        rec_roles = [target_role, "Lead Full Stack Architect", "Cloud Applications Engineer", "Technical Team Lead"]
    elif any(k in role_lower for k in ["devops", "cloud", "sre", "infrastructure"]):
        domain_benchmarks = ["Kubernetes Cluster Orchestration", "Terraform Infrastructure as Code", "Prometheus & Grafana Observability", "Site Reliability Engineering"]
        rec_roles = [target_role, "Cloud Solutions Architect", "SRE Lead", "Infrastructure Platform Engineer"]
    elif any(k in role_lower for k in ["cyber", "security", "infosec"]):
        domain_benchmarks = ["Zero Trust Architecture", "SIEM Threat Hunting", "Penetration Testing & Red Teaming", "Cloud Compliance & SOC2"]
        rec_roles = [target_role, "Cybersecurity Architect", "Security Operations Lead", "Threat Intelligence Specialist"]
    elif any(k in role_lower for k in ["backend", "api", "database"]):
        domain_benchmarks = ["Distributed Consensus & Raft", "High-Throughput Message Brokers (Kafka)", "Database Sharding & Partitioning", "gRPC Microservices"]
        rec_roles = [target_role, "Senior Backend Engineer", "Distributed Systems Architect", "Platform API Lead"]
    else:
        domain_benchmarks = ["Advanced System Design", "Cloud Architecture Deployment", "Scalable Database Optimization", "Automated Testing & CI/CD"]
        rec_roles = [target_role, "Senior Software Engineer", "Technical Solutions Architect", "Engineering Team Lead"]

    # Compute gaps by filtering out skills user already knows
    weaknesses = [
        g for g in domain_benchmarks
        if not any(g.lower() in s.lower() or s.lower() in g.lower() for s in user_skills)
    ][:4]
    if not weaknesses:
        weaknesses = ["High-Scale Distributed Architecture", "Production Observability & Monitoring", "Enterprise Cloud Cost Optimization"]

    # Compute realistic readiness percentage based on experience & skills count
    base_readiness = 65.0
    if "Intermediate" in exp_level:
        base_readiness = 75.0
    elif "Senior" in exp_level or "Lead" in exp_level or "Experienced" in exp_level:
        base_readiness = 85.0

    skill_bonus = min(12.0, len(user_skills) * 2.0)
    readiness = min(95.0, round(base_readiness + skill_bonus, 1))

    return {
        "career_direction": target_role,
        "current_level": exp_level,
        "strengths": strengths,
        "weaknesses": weaknesses,
        "recommended_roles": rec_roles,
        "career_readiness": readiness
    }

@router.post("/onboarding", response_model=StandardResponse[CareerDNAResponse])
async def submit_onboarding(payload: OnboardingSubmitRequest, authorization: Optional[str] = Header(None)):
    email = None
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ")[1]
        decoded = decode_token(token)
        email = decoded.get("sub")

    user_key = (email or "default_user").lower().strip()
    dna = calculate_dynamic_career_dna(payload)

    # Prepare document with user_email and user_id
    profile_data = payload.dict()
    profile_data["career_dna"] = dna
    profile_data["user_email"] = user_key
    profile_data["user_id"] = f"usr-{user_key.replace('@', '-').replace('.', '-')}"

    # 1. Save to persistent disk storage & memory
    storage.save_profile(user_key, profile_data)
    _fallback_profiles[user_key] = profile_data
    _fallback_dna[user_key] = dna

    # If full_name is provided, update user record in storage
    if payload.full_name:
        existing_user = storage.get_user_by_email(user_key)
        if existing_user:
            existing_user["full_name"] = payload.full_name
            storage.save_user(existing_user)

    # 2. Save to MongoDB if available
    try:
        db = get_database()
        if db is not None:
            await db.user_profiles.update_one(
                {"user_email": user_key},
                {"$set": profile_data},
                upsert=True
            )
            if payload.full_name:
                await db.users.update_one(
                    {"email": user_key},
                    {"$set": {"full_name": payload.full_name}}
                )
    except Exception as e:
        print(f"[profile.onboarding] MongoDB notice: {e}")

    return StandardResponse(data=CareerDNAResponse(**dna), message="Onboarding completed & Career DNA generated.")

@router.get("/me", response_model=StandardResponse[FullProfileResponse])
@router.get("", response_model=StandardResponse[FullProfileResponse])
async def get_my_profile(authorization: Optional[str] = Header(None)):
    """Fetch the full persistent profile for the currently authenticated user."""
    email = None
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ")[1]
        decoded = decode_token(token)
        email = decoded.get("sub")

    user_key = (email or "default_user").lower().strip()

    # 1. Check MongoDB first if connected
    try:
        db = get_database()
        if db is not None:
            doc = await db.user_profiles.find_one({"user_email": user_key})
            if doc:
                return StandardResponse(data=FullProfileResponse(
                    user_id=doc.get("user_id", f"usr-{user_key}"),
                    email=user_key,
                    full_name=doc.get("full_name", "Student User"),
                    education_level=doc.get("education_level", "Bachelor of Technology"),
                    university=doc.get("university", ""),
                    degree=doc.get("degree", ""),
                    graduation_year=doc.get("graduation_year", 2026),
                    current_skills=doc.get("current_skills", []),
                    interests=doc.get("interests", []),
                    career_goal=doc.get("career_goal", ""),
                    preferred_industry=doc.get("preferred_industry", ""),
                    target_role=doc.get("target_role", "Software Engineer"),
                    experience_level=doc.get("experience_level", "Intermediate"),
                    career_dna=CareerDNAResponse(**doc["career_dna"]) if "career_dna" in doc else None
                ))
    except Exception as e:
        print(f"[profile.me] MongoDB notice: {e}")

    # 2. Check persistent disk storage
    saved = storage.get_profile_by_email(user_key) or _fallback_profiles.get(user_key)
    if saved:
        return StandardResponse(data=FullProfileResponse(
            user_id=saved.get("user_id", f"usr-{user_key}"),
            email=user_key,
            full_name=saved.get("full_name", "Student User"),
            education_level=saved.get("education_level", "Bachelor of Technology"),
            university=saved.get("university", ""),
            degree=saved.get("degree", ""),
            graduation_year=saved.get("graduation_year", 2026),
            current_skills=saved.get("current_skills", []),
            interests=saved.get("interests", []),
            career_goal=saved.get("career_goal", ""),
            preferred_industry=saved.get("preferred_industry", ""),
            target_role=saved.get("target_role", "Software Engineer"),
            experience_level=saved.get("experience_level", "Intermediate"),
            career_dna=CareerDNAResponse(**saved["career_dna"]) if "career_dna" in saved else None
        ))

    # 3. Default empty profile for new account
    return StandardResponse(data=FullProfileResponse(
        user_id=f"usr-{user_key}",
        email=user_key,
        full_name="New Explorer",
        education_level="Bachelor of Technology",
        university="",
        degree="",
        graduation_year=2026,
        current_skills=[],
        interests=[],
        career_goal="",
        preferred_industry="",
        target_role="Software Engineer",
        experience_level="Intermediate",
        career_dna=None
    ))

@router.get("/dna", response_model=StandardResponse[Optional[CareerDNAResponse]])
async def get_career_dna(authorization: Optional[str] = Header(None)):
    email = None
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ")[1]
        decoded = decode_token(token)
        email = decoded.get("sub")

    user_key = (email or "default_user").lower().strip()

    # 1. Check persistent disk storage & memory
    saved = storage.get_profile_by_email(user_key) or _fallback_profiles.get(user_key)
    if saved and "career_dna" in saved:
        return StandardResponse(data=CareerDNAResponse(**saved["career_dna"]))

    if user_key in _fallback_dna:
        return StandardResponse(data=CareerDNAResponse(**_fallback_dna[user_key]))

    # 2. Check MongoDB
    try:
        db = get_database()
        if db is not None and email:
            doc = await db.user_profiles.find_one({"user_email": user_key})
            if doc and "career_dna" in doc:
                return StandardResponse(data=CareerDNAResponse(**doc["career_dna"]))
    except Exception as e:
        print(f"[profile.dna] MongoDB notice: {e}")

    return StandardResponse(data=None, message="Complete onboarding to generate your Career DNA.")

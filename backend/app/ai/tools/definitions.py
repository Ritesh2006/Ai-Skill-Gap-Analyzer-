from app.ai.tools.registry import tool_registry

async def search_jobs(query: str, location: str = "Remote"):
    return [
        {"title": f"{query} Engineer", "company": "TechCorp", "match_score": 92.0},
        {"title": f"Junior {query} Specialist", "company": "AI Labs", "match_score": 87.0}
    ]

async def get_user_profile(user_id: str):
    return {
        "user_id": user_id,
        "education": "B.S. Computer Science",
        "career_goal": "Machine Learning Engineer",
        "current_skills": ["Python", "SQL", "Git"],
        "readiness_score": 72.0
    }

async def calculate_skill_gap(current_skills: list, target_role: str):
    return {
        "target_role": target_role,
        "readiness": 68.0,
        "missing_skills": ["PyTorch", "Docker", "System Design"],
        "weak_skills": ["SQL", "Statistics"]
    }

# Register tools into registry
tool_registry.register_tool(
    name="search_jobs",
    description="Search active job listings and return normalized matches",
    input_schema={"query": "string", "location": "string"},
    func=search_jobs
)

tool_registry.register_tool(
    name="get_user_profile",
    description="Retrieve student background, goals, and current skill state",
    input_schema={"user_id": "string"},
    func=get_user_profile
)

tool_registry.register_tool(
    name="calculate_skill_gap",
    description="Compare candidate skills against target role industry benchmark requirements",
    input_schema={"current_skills": "array", "target_role": "string"},
    func=calculate_skill_gap
)

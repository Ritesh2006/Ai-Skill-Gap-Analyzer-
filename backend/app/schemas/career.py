from pydantic import BaseModel
from typing import List, Dict, Any

class CareerRecommendationItem(BaseModel):
    id: str
    title: str
    match_percentage: float
    why_this_career: str
    required_skills: List[str]
    current_skills: List[str]
    skill_gaps: List[str]
    difficulty: str
    learning_time: str
    avg_salary: str
    market_demand: str

class SkillRequirementItem(BaseModel):
    skill: str
    required_level: int
    current_level: int
    gap: int

class SkillGapResponse(BaseModel):
    target_role: str
    current_readiness: float
    target_readiness: float = 100.0
    gap_score: float
    missing_skills: List[str]
    weak_skills: List[str]
    strong_skills: List[str]
    detailed_requirements: List[SkillRequirementItem]

from pydantic import BaseModel
from typing import List, Dict, Any

class ResumeAnalysisResponse(BaseModel):
    id: str
    filename: str
    ats_score: float
    formatting_score: float
    technical_score: float
    project_score: float
    impact_score: float
    experience_score: float
    parsed_skills: List[str]
    parsed_experience: List[Dict[str, Any]]
    parsed_projects: List[Dict[str, Any]]
    actionable_recommendations: List[str]

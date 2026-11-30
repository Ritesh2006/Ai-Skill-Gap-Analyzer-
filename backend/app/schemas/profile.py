from pydantic import BaseModel
from typing import List, Optional, Any

class OnboardingSubmitRequest(BaseModel):
    full_name: Optional[str] = "Student User"
    education_level: Optional[str] = "Bachelor of Technology"
    university: Optional[str] = "University"
    degree: Optional[str] = "Computer Science"
    graduation_year: Optional[int] = 2026
    current_skills: Optional[List[str]] = []
    interests: Optional[List[str]] = []
    career_goal: Optional[str] = "AI Engineer"
    preferred_industry: Optional[str] = "AI Software"
    target_role: Optional[str] = "Machine Learning Engineer"
    experience_level: Optional[str] = "Intermediate"

class CareerDNAResponse(BaseModel):
    career_direction: str
    current_level: str
    strengths: List[str]
    weaknesses: List[str]
    recommended_roles: List[str]
    career_readiness: float

class FullProfileResponse(BaseModel):
    user_id: Optional[str] = "usr-current"
    email: Optional[str] = ""
    full_name: Optional[str] = "Student User"
    education_level: Optional[str] = "Bachelor of Technology"
    university: Optional[str] = ""
    degree: Optional[str] = ""
    graduation_year: Optional[int] = 2026
    current_skills: List[str] = []
    interests: List[str] = []
    career_goal: Optional[str] = ""
    preferred_industry: Optional[str] = ""
    target_role: Optional[str] = "Software Engineer"
    experience_level: Optional[str] = "Intermediate"
    career_dna: Optional[CareerDNAResponse] = None

class UserProfileResponse(BaseModel):
    id: str
    user_id: str
    education_level: Optional[str]
    university: Optional[str]
    degree: Optional[str]
    graduation_year: Optional[int]
    career_goal: Optional[str]
    preferred_industry: Optional[str]
    target_role: Optional[str]
    experience_level: Optional[str]
    career_readiness_score: float
    career_direction: str
    confidence: float
    strengths: List[str]
    weaknesses: List[str]

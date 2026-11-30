import uuid
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field

def generate_uuid() -> str:
    return str(uuid.uuid4())

def now_utc() -> str:
    return datetime.now(timezone.utc).isoformat()

class UserDocument(BaseModel):
    id: str = Field(default_factory=generate_uuid)
    email: str
    password_hash: str
    full_name: str
    role: str = "STUDENT"  # STUDENT, PROFESSIONAL, ADMIN
    is_active: bool = True
    created_at: str = Field(default_factory=now_utc)
    updated_at: str = Field(default_factory=now_utc)

class UserProfileDocument(BaseModel):
    id: str = Field(default_factory=generate_uuid)
    user_id: str
    bio: Optional[str] = None
    education_level: Optional[str] = None
    university: Optional[str] = None
    degree: Optional[str] = None
    graduation_year: Optional[int] = None
    career_goal: Optional[str] = None
    preferred_industry: Optional[str] = None
    target_role: Optional[str] = None
    experience_level: Optional[str] = "Entry"  # Entry, Mid, Senior
    career_readiness_score: float = 68.0
    career_direction: str = "Data Science & AI"
    confidence: float = 89.0
    strengths: List[str] = Field(default_factory=list)
    weaknesses: List[str] = Field(default_factory=list)
    created_at: str = Field(default_factory=now_utc)
    updated_at: str = Field(default_factory=now_utc)

class ResumeDocument(BaseModel):
    id: str = Field(default_factory=generate_uuid)
    user_id: str
    filename: str
    raw_text: Optional[str] = None
    ats_score: float = 78.0
    formatting_score: float = 91.0
    technical_score: float = 79.0
    project_score: float = 72.0
    impact_score: float = 64.0
    experience_score: float = 68.0
    parsed_data: Dict[str, Any] = Field(default_factory=dict)
    recommendations: List[str] = Field(default_factory=list)
    created_at: str = Field(default_factory=now_utc)

class CareerDocument(BaseModel):
    id: str = Field(default_factory=generate_uuid)
    title: str
    description: str
    industry: str
    avg_salary: Optional[str] = None
    market_demand: str = "High"
    required_skills: List[str] = Field(default_factory=list)
    difficulty: str = "Medium"
    growth_rate: str = "+24% YoY"

class RoadmapDocument(BaseModel):
    id: str = Field(default_factory=generate_uuid)
    user_id: str
    target_role: str
    total_phases: int = 5
    progress_percentage: float = 0.0
    phases: List[Dict[str, Any]] = Field(default_factory=list)
    created_at: str = Field(default_factory=now_utc)

class InterviewDocument(BaseModel):
    id: str = Field(default_factory=generate_uuid)
    user_id: str
    target_role: str
    status: str = "IN_PROGRESS"  # IN_PROGRESS, COMPLETED
    overall_score: float = 0.0
    communication_score: float = 0.0
    technical_score: float = 0.0
    problem_solving_score: float = 0.0
    confidence_score: float = 0.0
    clarity_score: float = 0.0
    domain_score: float = 0.0
    questions: List[Dict[str, Any]] = Field(default_factory=list)
    evaluations: Dict[str, Any] = Field(default_factory=dict)
    created_at: str = Field(default_factory=now_utc)

class JobDocument(BaseModel):
    id: str = Field(default_factory=generate_uuid)
    title: str
    company: str
    location: str
    is_remote: bool = False
    salary: Optional[str] = None
    description: str
    skills: List[str] = Field(default_factory=list)
    employment_type: str = "Full-time"
    source: str = "Adzuna API"
    source_url: Optional[str] = None
    posted_at: str = Field(default_factory=now_utc)


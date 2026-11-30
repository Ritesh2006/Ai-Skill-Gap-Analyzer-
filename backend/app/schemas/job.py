from pydantic import BaseModel
from typing import List, Optional

class JobItem(BaseModel):
    id: str
    title: str
    company: str
    location: str
    is_remote: bool
    salary: Optional[str] = None
    description: str
    skills: List[str]
    category: Optional[str] = "Engineering"
    experience_level: Optional[str] = "Intermediate"
    employment_type: str = "Full-Time"
    source: str = "Job Engine"
    source_url: str = ""
    posted_at: str = "Recently"
    match_score: Optional[float] = 85.0
    matching_skills: Optional[List[str]] = []
    missing_skills: Optional[List[str]] = []

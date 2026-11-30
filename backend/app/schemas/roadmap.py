from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional

class RoadmapPhaseItem(BaseModel):
    id: str
    phase_number: int
    title: str
    duration: str
    description: str
    topics: List[str]
    resources: List[Dict[str, str]]
    projects: List[str]
    is_completed: bool = False

class RoadmapResponse(BaseModel):
    id: str
    target_role: str
    total_phases: int
    progress_percentage: float
    phases: List[RoadmapPhaseItem]

# ==============================================================================
# MIND MAP SCHEMAS (Interactive Radial Mind Map Powered by Gemini)
# ==============================================================================

class MindMapResource(BaseModel):
    name: str
    type: str = "Docs"  # 'Video' | 'Docs' | 'Lab'
    url: str

class MindMapSubNode(BaseModel):
    id: str
    number: str
    title: str
    description: str
    estimatedHours: int = 15
    resources: List[MindMapResource] = Field(default_factory=list)

class MindMapBranch(BaseModel):
    id: str
    side: str = "left"  # 'left' | 'right'
    stepNumber: str
    title: str
    colorHex: str = "#3B82F6"
    bgGradient: str = "from-blue-600 to-indigo-700"
    pillColor: str = "bg-blue-600 text-white"
    subColor: str = "border-blue-400/40 text-blue-600 dark:text-blue-400"
    iconName: str = "Code"
    subNodes: List[MindMapSubNode] = Field(default_factory=list)

class MindMapResponse(BaseModel):
    id: str
    target_role: str
    title: str
    summary: str
    total_estimated_hours: int
    branches: List[MindMapBranch]
    created_at: str
    ai_provider: str = "Google Gemini"
    model_version: str = "gemini-flash-lite-latest"

class GenerateMindMapRequest(BaseModel):
    target_role: str = "Machine Learning Engineer"
    custom_topic: Optional[str] = None
    force_refresh: bool = True

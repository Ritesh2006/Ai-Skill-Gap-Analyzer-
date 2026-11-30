from typing import Optional
from fastapi import APIRouter, HTTPException, Query, status
from app.schemas.roadmap import RoadmapResponse, RoadmapPhaseItem, MindMapResponse, GenerateMindMapRequest
from app.schemas.common import StandardResponse
from app.services.mindmap_service import mindmap_service
from app.core.database import get_database
from app.core.persistent_store import storage

router = APIRouter(prefix="/roadmap", tags=["Learning Roadmap"])


@router.get("", response_model=StandardResponse[RoadmapResponse])
async def get_roadmap(target_role: Optional[str] = Query("Machine Learning Engineer")):
    role = (target_role or "Machine Learning Engineer").strip()

    try:
        db = get_database()
        if db is not None:
            cached = await db.mindmaps.find_one({"target_role": role}, sort=[("_id", -1)])
            if cached:
                cached.pop("_id", None)
                mm = MindMapResponse(**cached)
                return StandardResponse(data=_mindmap_to_roadmap(mm))
    except Exception:
        pass

    local_mm = storage.get_mindmap(role)
    if local_mm:
        return StandardResponse(data=_mindmap_to_roadmap(MindMapResponse(**local_mm)))

    try:
        mm = await mindmap_service.generate_mindmap(target_role=role)
        return StandardResponse(data=_mindmap_to_roadmap(mm))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Live AI roadmap generation unavailable: {exc}",
        )


def _mindmap_to_roadmap(mm: MindMapResponse) -> RoadmapResponse:
    phases = []
    for idx, b in enumerate(mm.branches):
        total_h = sum(s.estimatedHours for s in b.subNodes)
        phases.append(
            RoadmapPhaseItem(
                id=b.id,
                phase_number=idx + 1,
                title=b.title,
                duration=f"{max(1, round(total_h / 10))} weeks",
                description="; ".join(s.description for s in b.subNodes if s.description),
                topics=[s.title for s in b.subNodes],
                resources=[
                    {"title": r.name, "url": r.url}
                    for s in b.subNodes
                    for r in s.resources[:1]
                ],
                projects=[f"Hands-on milestone covering {b.subNodes[0].title}"] if b.subNodes else [],
                is_completed=False,
            )
        )
    return RoadmapResponse(
        id=mm.id,
        target_role=mm.target_role,
        total_phases=len(phases),
        progress_percentage=0.0,
        phases=phases,
    )


@router.post("/mindmap/generate", response_model=StandardResponse[MindMapResponse])
async def generate_mindmap(payload: GenerateMindMapRequest):
    try:
        result = await mindmap_service.generate_mindmap(
            target_role=payload.target_role,
            custom_topic=payload.custom_topic,
        )
        return StandardResponse(
            data=result,
            message=f"Fresh Mind Map generated successfully with {result.ai_provider} for '{result.target_role}'",
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Live AI Mind Map generation unavailable: {exc}",
        )


@router.get("/mindmap", response_model=StandardResponse[MindMapResponse])
async def get_mindmap(target_role: Optional[str] = Query("Machine Learning Engineer")):
    role = (target_role or "Machine Learning Engineer").strip()
    try:
        db = get_database()
        if db is not None:
            cached = await db.mindmaps.find_one({"target_role": role}, sort=[("_id", -1)])
            if cached:
                cached.pop("_id", None)
                return StandardResponse(data=MindMapResponse(**cached))
    except Exception as e:
        print(f"[mindmap.get] MongoDB notice: {e}")

    local_cached = storage.get_mindmap(role)
    if local_cached:
        return StandardResponse(data=MindMapResponse(**local_cached))

    try:
        result = await mindmap_service.generate_mindmap(target_role=role)
        return StandardResponse(data=result)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Live AI Mind Map generation unavailable: {exc}",
        )

import io
import uuid
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, UploadFile, File, Form, Header, HTTPException, status
from fastapi.responses import Response
from pydantic import BaseModel
from PyPDF2 import PdfReader
from docx import Document
from app.schemas.resume import ResumeAnalysisResponse
from app.schemas.common import StandardResponse
from app.core.database import get_database
from app.core.security import decode_token
from app.core.persistent_store import storage
from app.integrations.llm.gateway import run_live_json_task
from app.services.resume_export_service import build_resume_pdf_bytes, build_resume_docx_bytes

router = APIRouter(prefix="/resume", tags=["Resume Intelligence"])


class ResumeAuditTextRequest(BaseModel):
    resume_text: str
    filename: str = "Resume_Draft.md"
    target_role: str = "Software Engineer"


class ResumeExportRequest(BaseModel):
    fullName: Optional[str] = ""
    targetRole: Optional[str] = ""
    email: Optional[str] = ""
    phone: Optional[str] = ""
    location: Optional[str] = ""
    linkedin: Optional[str] = ""
    github: Optional[str] = ""
    website: Optional[str] = ""
    summary: Optional[str] = ""
    skills: Optional[Dict[str, Any]] = None
    experiences: Optional[List[Dict[str, Any]]] = None
    projects: Optional[List[Dict[str, Any]]] = None
    education: Optional[Dict[str, Any]] = None
    certifications: Optional[List[Dict[str, Any]]] = None
    photoUrl: Optional[str] = ""


def _resolve_user_key(authorization: Optional[str]) -> str:
    if authorization and authorization.startswith("Bearer "):
        decoded = decode_token(authorization.split(" ", 1)[1])
        if decoded.get("sub"):
            return str(decoded["sub"]).lower().strip()
    return "default_user"


def _extract_document_text(filename: str, raw_bytes: bytes) -> str:
    lower = (filename or "").lower()
    if lower.endswith(".pdf"):
        reader = PdfReader(io.BytesIO(raw_bytes))
        pages = [page.extract_text() or "" for page in reader.pages]
        return "\n".join(pages).strip()
    if lower.endswith(".docx"):
        doc = Document(io.BytesIO(raw_bytes))
        return "\n".join(p.text for p in doc.paragraphs if p.text.strip()).strip()
    return raw_bytes.decode("utf-8", errors="ignore").strip()


async def _run_ats_audit(
    user_key: str, filename: str, resume_text: str, target_role: str
) -> ResumeAnalysisResponse:
    prompt = f"""
Perform a strict, truthful ATS (Applicant Tracking System) audit and entity extraction on this real candidate resume for Target Role: "{target_role}".

RESUME CONTENT:
{resume_text[:12000]}

Score accurately from 0-100 based strictly on evidence present in the resume (do not inflate vague resumes):
- `ats_score`: Overall ATS alignment with "{target_role}"
- `formatting_score`: Section clarity, scannability, bullet cleanliness
- `technical_score`: Depth & accuracy of relevant technical skills matching "{target_role}"
- `project_score`: Concrete technical complexity & engineering ownership in projects
- `impact_score`: Presence of quantified metrics (%, latency, scale, revenue, throughput)
- `experience_score`: Relevant role progression & work highlights

Extract actual `parsed_skills`, `parsed_experience` (list of objects with `title`, `company`, `duration`, `highlights`), `parsed_projects` (list with `title`, `tech_stack`, `impact`), and 4 concrete, resume-specific `actionable_recommendations`.

Output strictly this JSON schema:
{{
  "ats_score": 82.0,
  "formatting_score": 88.0,
  "technical_score": 80.0,
  "project_score": 78.0,
  "impact_score": 72.0,
  "experience_score": 81.0,
  "parsed_skills": ["Skill 1", "Skill 2"],
  "parsed_experience": [
    {{"title": "Role", "company": "Company", "duration": "Dates", "highlights": ["Bullet 1"]}}
  ],
  "parsed_projects": [
    {{"title": "Project Name", "tech_stack": ["Tech 1"], "impact": "Summary"}}
  ],
  "actionable_recommendations": ["Concrete rewrite/fix 1", "Concrete rewrite/fix 2"]
}}
"""
    raw, _ = await run_live_json_task(
        agent_name="Resume ATS Intelligence",
        task_label=f"Audited '{filename}' for '{target_role}'",
        prompt=prompt,
        system_prompt=f"Enterprise ATS Auditor ({target_role})",
        temperature=0.25,
        user_label=user_key,
    )

    if not isinstance(raw, dict):
        raise ValueError("AI engine returned invalid ATS audit payload.")

    def sc(key: str) -> float:
        try:
            return max(0.0, min(100.0, round(float(raw.get(key, 0.0)), 1)))
        except Exception:
            return 0.0

    analysis = {
        "id": f"res-{uuid.uuid4().hex[:8]}",
        "filename": filename,
        "ats_score": sc("ats_score"),
        "formatting_score": sc("formatting_score"),
        "technical_score": sc("technical_score"),
        "project_score": sc("project_score"),
        "impact_score": sc("impact_score"),
        "experience_score": sc("experience_score"),
        "parsed_skills": [str(s) for s in (raw.get("parsed_skills") or [])],
        "parsed_experience": list(raw.get("parsed_experience") or []),
        "parsed_projects": list(raw.get("parsed_projects") or []),
        "actionable_recommendations": [str(s) for s in (raw.get("actionable_recommendations") or [])],
    }

    storage.save_resume(user_key, analysis)
    try:
        db = get_database()
        if db is not None:
            await db.resumes.insert_one(
                {"user_id": user_key, "filename": filename, "analysis": analysis}
            )
    except Exception as e:
        print(f"[resume.save] MongoDB notice: {e}")

    return ResumeAnalysisResponse(**analysis)


@router.post("/export/pdf")
async def export_resume_pdf(payload: ResumeExportRequest):
    """Generates and returns a real selectable-text binary PDF download."""
    try:
        pdf_bytes, filename = build_resume_pdf_bytes(payload.model_dump())
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"',
                "Access-Control-Expose-Headers": "Content-Disposition",
            },
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate resume PDF: {exc}",
        )


@router.post("/export/docx")
async def export_resume_docx(payload: ResumeExportRequest):
    """Generates and returns a real binary Microsoft Word DOCX download."""
    try:
        docx_bytes, filename = build_resume_docx_bytes(payload.model_dump())
        return Response(
            content=docx_bytes,
            media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"',
                "Access-Control-Expose-Headers": "Content-Disposition",
            },
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate resume DOCX: {exc}",
        )


@router.post("/upload", response_model=StandardResponse[ResumeAnalysisResponse])
async def upload_resume(
    file: UploadFile = File(...),
    target_role: str = Form("Software Engineer"),
    authorization: Optional[str] = Header(None),
):
    user_key = _resolve_user_key(authorization)
    raw_bytes = await file.read()
    extracted = _extract_document_text(file.filename or "resume.txt", raw_bytes)
    if len(extracted) < 30:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not extract readable text from uploaded resume file. Please upload a text-based PDF, DOCX, or TXT file.",
        )

    try:
        res = await _run_ats_audit(user_key, file.filename or "uploaded_resume.pdf", extracted, target_role)
        return StandardResponse(data=res, message="Resume parsed and audited by live AI engine.")
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Live AI resume parsing unavailable: {exc}",
        )


@router.post("/audit-text", response_model=StandardResponse[ResumeAnalysisResponse])
async def audit_resume_text(
    payload: ResumeAuditTextRequest,
    authorization: Optional[str] = Header(None),
):
    user_key = _resolve_user_key(authorization)
    if len(payload.resume_text.strip()) < 30:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide sufficient resume content to audit.",
        )

    try:
        res = await _run_ats_audit(user_key, payload.filename, payload.resume_text, payload.target_role)
        return StandardResponse(data=res, message="Resume draft audited by live AI engine.")
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Live AI resume audit unavailable: {exc}",
        )


@router.get("/analysis", response_model=StandardResponse[Optional[ResumeAnalysisResponse]])
async def get_resume_analysis(authorization: Optional[str] = Header(None)):
    user_key = _resolve_user_key(authorization)

    try:
        db = get_database()
        if db is not None:
            latest = await db.resumes.find_one({"user_id": user_key}, sort=[("_id", -1)])
            if latest and "analysis" in latest:
                return StandardResponse(data=ResumeAnalysisResponse(**latest["analysis"]))
    except Exception as e:
        print(f"[resume.analysis] MongoDB notice: {e}")

    saved = storage.get_resume(user_key)
    if saved:
        return StandardResponse(data=ResumeAnalysisResponse(**saved))

    return StandardResponse(data=None, message="No resume uploaded or audited yet.")

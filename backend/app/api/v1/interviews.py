import uuid
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, Header, HTTPException, status
from app.schemas.interview import (
    InterviewCreateRequest,
    InterviewEvaluationResponse,
    InterviewQuestionsGenerateRequest,
    InterviewQuestionsGenerateResponse,
    EvaluateAnswerRequest,
    EvaluateAnswerResponse,
)
from app.schemas.common import StandardResponse
from app.core.database import get_database
from app.core.security import decode_token
from app.core.persistent_store import storage
from app.services.interview_service import interview_ai_service

router = APIRouter(prefix="/interviews", tags=["AI Interview System"])


def _resolve_user_key(authorization: Optional[str]) -> str:
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1]
        decoded = decode_token(token)
        sub = decoded.get("sub")
        if sub:
            return str(sub).lower().strip()
    return "default_user"


@router.post("/questions/generate", response_model=StandardResponse[InterviewQuestionsGenerateResponse])
async def generate_interview_questions(
    payload: InterviewQuestionsGenerateRequest,
    authorization: Optional[str] = Header(None),
):
    """
    Generates live, role-specific interview questions via Llama 3 or Google Gemini API.
    Zero static or sample question banks are used.
    """
    user_key = _resolve_user_key(authorization)
    skills = list(payload.user_skills or [])

    if not skills:
        profile = storage.get_profile_by_email(user_key)
        if profile and profile.get("current_skills"):
            skills = list(profile["current_skills"])
        else:
            try:
                db = get_database()
                if db is not None:
                    doc = await db.user_profiles.find_one({"user_email": user_key})
                    if doc and doc.get("current_skills"):
                        skills = list(doc["current_skills"])
            except Exception:
                pass

    try:
        result = await interview_ai_service.generate_questions(
            target_role=payload.target_role,
            experience_level=payload.experience_level,
            interview_focus=payload.interview_focus,
            num_questions=payload.num_questions,
            persona_name=payload.persona_name,
            user_skills=skills,
            exclude_questions=payload.exclude_questions,
            preferred_provider=payload.preferred_provider,
            user_label=user_key,
        )
        return StandardResponse(
            data=result,
            message=f"Generated {len(result.questions)} real interview questions with {result.ai_provider}",
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Live AI question generation failed: {exc}",
        )


@router.post("/evaluate-answer", response_model=StandardResponse[EvaluateAnswerResponse])
async def evaluate_candidate_answer(
    payload: EvaluateAnswerRequest,
    authorization: Optional[str] = Header(None),
):
    """
    Evaluates a candidate's live spoken/typed answer via Llama 3 or Google Gemini API
    and crafts an authentic spoken interviewer acknowledgment & transition.
    """
    user_key = _resolve_user_key(authorization)
    try:
        result = await interview_ai_service.evaluate_answer(
            target_role=payload.target_role,
            question_text=payload.question_text,
            candidate_answer=payload.candidate_answer,
            experience_level=payload.experience_level,
            persona_name=payload.persona_name,
            next_question_text=payload.next_question_text,
            preferred_provider=payload.preferred_provider,
            user_label=user_key,
        )
        return StandardResponse(data=result, message="Answer evaluated by live AI interviewer.")
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Live AI answer evaluation failed: {exc}",
        )


@router.post("", response_model=StandardResponse[InterviewEvaluationResponse])
async def create_interview(
    payload: InterviewCreateRequest,
    authorization: Optional[str] = Header(None),
):
    user_key = _resolve_user_key(authorization)
    raw_questions = [q.dict() for q in (payload.questions or [])]

    if not raw_questions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot record an interview evaluation without answered questions.",
        )

    synthesized: dict = {}
    if payload.overall_score is None or not payload.strengths or not payload.weaknesses:
        try:
            synthesized = await interview_ai_service.evaluate_session(
                target_role=payload.target_role,
                questions=raw_questions,
                experience_level=payload.experience_level,
                persona_name=payload.persona_name,
                preferred_provider=payload.preferred_provider,
                user_label=user_key,
            )
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Live AI session evaluation failed: {exc}",
            )

    eval_data = {
        "id": f"int-{uuid.uuid4().hex[:8]}",
        "target_role": payload.target_role,
        "status": "COMPLETED",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "ai_provider": synthesized.get("ai_provider", payload.preferred_provider),
        "overall_score": payload.overall_score if payload.overall_score is not None else synthesized.get("overall_score", 0.0),
        "communication_score": payload.communication_score if payload.communication_score is not None else synthesized.get("communication_score", 0.0),
        "technical_score": payload.technical_score if payload.technical_score is not None else synthesized.get("technical_score", 0.0),
        "problem_solving_score": payload.problem_solving_score if payload.problem_solving_score is not None else synthesized.get("problem_solving_score", 0.0),
        "confidence_score": payload.confidence_score if payload.confidence_score is not None else synthesized.get("confidence_score", 0.0),
        "clarity_score": payload.clarity_score if payload.clarity_score is not None else synthesized.get("clarity_score", 0.0),
        "domain_score": payload.domain_score if payload.domain_score is not None else synthesized.get("domain_score", 0.0),
        "strengths": payload.strengths if payload.strengths else synthesized.get("strengths", []),
        "weaknesses": payload.weaknesses if payload.weaknesses else synthesized.get("weaknesses", []),
        "questions": raw_questions,
    }

    storage.save_interview(user_key, dict(eval_data))

    try:
        db = get_database()
        if db is not None:
            doc = dict(eval_data)
            doc["user_id"] = user_key
            await db.interviews.insert_one(doc)
    except Exception as e:
        print(f"[interviews.create] MongoDB notice: {e}")

    return StandardResponse(
        data=InterviewEvaluationResponse(**eval_data),
        message="Live Interview evaluation synthesized and recorded.",
    )


@router.get("/latest", response_model=StandardResponse[Optional[InterviewEvaluationResponse]])
async def get_latest_interview(authorization: Optional[str] = Header(None)):
    user_key = _resolve_user_key(authorization)

    try:
        db = get_database()
        if db is not None:
            latest = await db.interviews.find_one({"user_id": user_key}, sort=[("_id", -1)])
            if latest:
                latest.pop("_id", None)
                latest.pop("user_id", None)
                return StandardResponse(data=InterviewEvaluationResponse(**latest))
    except Exception as e:
        print(f"[interviews.latest] MongoDB notice: {e}")

    saved = storage.get_latest_interview(user_key)
    if saved:
        return StandardResponse(data=InterviewEvaluationResponse(**saved))

    return StandardResponse(data=None, message="No completed interview session recorded yet.")


@router.get("/history", response_model=StandardResponse[List[InterviewEvaluationResponse]])
async def get_interview_history(authorization: Optional[str] = Header(None)):
    user_key = _resolve_user_key(authorization)

    try:
        db = get_database()
        if db is not None:
            cursor = db.interviews.find({"user_id": user_key}).sort("_id", -1).limit(20)
            docs = await cursor.to_list(length=20)
            if docs:
                cleaned = []
                for d in docs:
                    d.pop("_id", None)
                    d.pop("user_id", None)
                    cleaned.append(InterviewEvaluationResponse(**d))
                return StandardResponse(data=cleaned)
    except Exception as e:
        print(f"[interviews.history] MongoDB notice: {e}")

    saved_list = storage.get_all_interviews(user_key)
    saved_list.reverse()
    return StandardResponse(data=[InterviewEvaluationResponse(**item) for item in saved_list])

from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from app.integrations.llm.gateway import run_live_json_task
from app.schemas.interview import (
    QuestionItem,
    InterviewQuestionsGenerateResponse,
    EvaluateAnswerResponse,
)


class InterviewAIService:
    """
    Generates authentic technical, architectural, and behavioral interview questions
    and real-time candidate evaluations directly via Llama 3 or Google Gemini API.
    """

    async def generate_questions(
        self,
        target_role: str,
        experience_level: str = "Mid-Level",
        interview_focus: str = "Mixed Technical & Behavioral",
        num_questions: int = 5,
        persona_name: Optional[str] = "Sophia Vance",
        user_skills: Optional[List[str]] = None,
        exclude_questions: Optional[List[str]] = None,
        preferred_provider: str = "auto",
        user_label: str = "Candidate",
    ) -> InterviewQuestionsGenerateResponse:
        skills_str = ", ".join(user_skills or []) if user_skills else "general modern software & engineering tools"
        exclude_block = ""
        if exclude_questions:
            recent = "\n".join(f"- {q}" for q in exclude_questions[-12:])
            exclude_block = f"\nDo NOT repeat or closely paraphrase any of these already-asked questions:\n{recent}\n"

        prompt = f"""
You are {persona_name or 'a Principal Hiring Panelist'} conducting a live spoken video interview for the role:
Target Role: "{target_role}"
Experience Level: "{experience_level}"
Interview Focus: "{interview_focus}"
Candidate Background Skills: {skills_str}
Number of Questions: {num_questions}
{exclude_block}

Generate {num_questions} REAL, industry-authentic interview questions as actually asked in top engineering & AI interviews.
Guidelines:
1. Questions must feel conversational yet technically demanding when spoken aloud by a human interviewer.
2. Progress thoughtfully:
   - Q1: Role-specific background & concrete real system experience probe.
   - Middle Questions: Practical architecture, debugging production failures, performance trade-offs, data/model design tailored specifically to "{target_role}" at "{experience_level}" level.
   - Final Question: High-signal situational/ownership scenario or real trade-off decision.
3. Keep each question crisp and spoken-ready (1–3 sentences, natural phrasing, zero bullet lists inside question text).
4. Vary `type` across: "Introductory", "Technical", "Architecture", "Debugging", "Behavioral".

Output strictly this JSON object schema:
{{
  "questions": [
    {{
      "id": 1,
      "text": "The actual interview question to ask aloud",
      "type": "Technical",
      "topic": "Specific engineering topic",
      "difficulty": "{experience_level}",
      "expected_signals": ["key signal 1", "key signal 2"]
    }}
  ]
}}
"""
        raw, meta = await run_live_json_task(
            agent_name="Live Interview Question Agent",
            task_label=f"Generated {num_questions} real '{target_role}' ({experience_level}) questions",
            prompt=prompt,
            system_prompt=f"Live Technical Interviewer: {persona_name} | Role: {target_role}",
            preferred_provider=preferred_provider,
            temperature=0.75,
            user_label=user_label,
        )

        raw_questions = raw.get("questions", []) if isinstance(raw, dict) else raw
        if not isinstance(raw_questions, list) or len(raw_questions) == 0:
            raise ValueError("LLM did not return any interview questions.")

        parsed: List[QuestionItem] = []
        for idx, item in enumerate(raw_questions[:num_questions]):
            if not isinstance(item, dict) or not str(item.get("text", "")).strip():
                continue
            parsed.append(
                QuestionItem(
                    id=idx + 1,
                    text=str(item["text"]).strip(),
                    type=str(item.get("type", "Technical")).strip(),
                    topic=str(item.get("topic", target_role)).strip(),
                    difficulty=str(item.get("difficulty", experience_level)).strip(),
                    expected_signals=[str(s) for s in (item.get("expected_signals") or [])][:4],
                )
            )

        if not parsed:
            raise ValueError("LLM returned malformed interview questions without valid text.")

        return InterviewQuestionsGenerateResponse(
            target_role=target_role,
            experience_level=experience_level,
            ai_provider=meta.get("provider", "AI Engine"),
            model=meta.get("model", ""),
            generated_at=datetime.now(timezone.utc).isoformat(),
            questions=parsed,
        )

    async def evaluate_answer(
        self,
        target_role: str,
        question_text: str,
        candidate_answer: str,
        experience_level: str = "Mid-Level",
        persona_name: str = "Sophia Vance",
        next_question_text: Optional[str] = None,
        preferred_provider: str = "auto",
        user_label: str = "Candidate",
    ) -> EvaluateAnswerResponse:
        next_instruction = (
            f'Then conclude `interviewer_reply` by transitioning naturally into asking this next question: "{next_question_text}"'
            if next_question_text
            else "Then conclude `interviewer_reply` by wrapping up the interview warmly before generating their report."
        )

        prompt = f"""
You are {persona_name} interviewing a candidate for "{target_role}" ({experience_level}).

Question Asked:
"{question_text}"

Candidate Answer:
"{candidate_answer}"

Evaluate the candidate's answer strictly on real technical substance, clarity, and alignment with the question (if skipped, very vague, off-topic, or factually wrong, score low 25-55; if solid/specific with real metrics or trade-offs, score 75-96).

Also craft `interviewer_reply`: 1 concise conversational acknowledgment sentence reacting directly to what the candidate said (no generic fluff). {next_instruction}
Wait: keep `interviewer_reply` purely as the natural 1-sentence reaction + bridge; if `next_question_text` is provided, include the transition smoothly so it can be spoken directly aloud. Do not repeat words unnecessarily.

Return strictly this JSON schema:
{{
  "score": 84,
  "feedback": "2-sentence rigorous technical assessment citing specifics from candidate answer.",
  "strengths": ["specific point they got right"],
  "improvement_tip": "1 actionable improvement suggestion.",
  "interviewer_reply": "Concise spoken response from {persona_name} acknowledging their point and moving smoothly to the next step."
}}
"""
        raw, meta = await run_live_json_task(
            agent_name="Live Interview Evaluator Agent",
            task_label=f"Evaluated candidate answer for '{target_role}'",
            prompt=prompt,
            system_prompt=f"Interviewer Persona: {persona_name} | Strict Real Rubric",
            preferred_provider=preferred_provider,
            temperature=0.35,
            user_label=user_label,
        )

        if not isinstance(raw, dict):
            raise ValueError("LLM did not return structured evaluation JSON.")

        score = float(raw.get("score", 70))
        score = max(0.0, min(100.0, round(score, 1)))

        return EvaluateAnswerResponse(
            score=score,
            feedback=str(raw.get("feedback", "Evaluation completed.")).strip(),
            interviewer_reply=str(raw.get("interviewer_reply", "Thank you for sharing that.")).strip(),
            strengths=[str(s) for s in (raw.get("strengths") or [])][:3],
            improvement_tip=str(raw.get("improvement_tip", "")).strip(),
            ai_provider=f"{meta.get('provider', 'AI')} ({meta.get('model', '')})".strip(),
        )

    async def evaluate_session(
        self,
        target_role: str,
        questions: List[Dict[str, Any]],
        experience_level: str = "Mid-Level",
        persona_name: str = "Sophia Vance",
        preferred_provider: str = "auto",
        user_label: str = "Candidate",
    ) -> Dict[str, Any]:
        qa_lines = []
        for idx, q in enumerate(questions):
            qa_lines.append(
                f"Q{idx + 1}: {q.get('text')}\n"
                f"Candidate Answer: {q.get('candidate_answer') or '(No answer provided)'}\n"
                f"Per-Question Score: {q.get('evaluation_score')}"
            )
        transcript_text = "\n\n".join(qa_lines)

        prompt = f"""
You are {persona_name}, completing an executive technical interview assessment for "{target_role}" ({experience_level}).
Analyze this actual Q&A interview transcript and compute authentic, evidence-grounded scores (0-100) plus specific strengths and weaknesses citing the candidate's actual responses:

{transcript_text}

Return strictly this JSON schema:
{{
  "overall_score": 84,
  "technical_score": 85,
  "communication_score": 82,
  "problem_solving_score": 83,
  "confidence_score": 80,
  "clarity_score": 85,
  "domain_score": 84,
  "strengths": ["specific observed strength 1", "specific observed strength 2", "specific observed strength 3"],
  "weaknesses": ["specific actionable gap 1", "specific actionable gap 2"]
}}
"""
        raw, meta = await run_live_json_task(
            agent_name="Live Interview Session Report Agent",
            task_label=f"Synthesized final interview evaluation for '{target_role}'",
            prompt=prompt,
            system_prompt=f"Hiring Panel Evaluation ({target_role})",
            preferred_provider=preferred_provider,
            temperature=0.3,
            user_label=user_label,
        )

        def clamp(v: Any, default: float = 75.0) -> float:
            try:
                return max(0.0, min(100.0, round(float(v), 1)))
            except Exception:
                return default

        return {
            "overall_score": clamp(raw.get("overall_score")),
            "technical_score": clamp(raw.get("technical_score")),
            "communication_score": clamp(raw.get("communication_score")),
            "problem_solving_score": clamp(raw.get("problem_solving_score")),
            "confidence_score": clamp(raw.get("confidence_score")),
            "clarity_score": clamp(raw.get("clarity_score")),
            "domain_score": clamp(raw.get("domain_score")),
            "strengths": [str(s) for s in (raw.get("strengths") or []) if str(s).strip()][:4],
            "weaknesses": [str(w) for w in (raw.get("weaknesses") or []) if str(w).strip()][:4],
            "ai_provider": f"{meta.get('provider', 'AI')} ({meta.get('model', '')})".strip(),
        }


interview_ai_service = InterviewAIService()

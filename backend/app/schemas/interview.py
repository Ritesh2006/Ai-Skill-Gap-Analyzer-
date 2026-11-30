from pydantic import BaseModel, Field
from typing import List, Optional


class QuestionItem(BaseModel):
    id: int
    text: str
    type: str  # Technical, Architecture, Behavioral, Situational, Debugging
    topic: Optional[str] = None
    difficulty: Optional[str] = None
    expected_signals: Optional[List[str]] = None
    candidate_answer: Optional[str] = None
    evaluation_score: Optional[float] = None
    feedback: Optional[str] = None


class InterviewQuestionsGenerateRequest(BaseModel):
    target_role: str = "Machine Learning Engineer"
    experience_level: str = "Mid-Level"
    interview_focus: str = "Mixed Technical & Behavioral"
    num_questions: int = Field(default=5, ge=3, le=8)
    persona_name: Optional[str] = "Sophia Vance"
    user_skills: Optional[List[str]] = None
    exclude_questions: Optional[List[str]] = None
    preferred_provider: str = "auto"  # "auto" | "llama3" | "gemini"


class InterviewQuestionsGenerateResponse(BaseModel):
    target_role: str
    experience_level: str
    ai_provider: str
    model: str
    generated_at: str
    questions: List[QuestionItem]


class EvaluateAnswerRequest(BaseModel):
    target_role: str
    experience_level: str = "Mid-Level"
    persona_name: str = "Sophia Vance"
    question_text: str
    candidate_answer: str
    next_question_text: Optional[str] = None
    preferred_provider: str = "auto"


class EvaluateAnswerResponse(BaseModel):
    score: float
    feedback: str
    interviewer_reply: str
    strengths: List[str] = []
    improvement_tip: str = ""
    ai_provider: str


class InterviewCreateRequest(BaseModel):
    target_role: str
    experience_level: str = "Mid-Level"
    persona_name: str = "Sophia Vance"
    preferred_provider: str = "auto"
    overall_score: Optional[float] = None
    communication_score: Optional[float] = None
    technical_score: Optional[float] = None
    problem_solving_score: Optional[float] = None
    confidence_score: Optional[float] = None
    clarity_score: Optional[float] = None
    domain_score: Optional[float] = None
    strengths: Optional[List[str]] = None
    weaknesses: Optional[List[str]] = None
    questions: Optional[List[QuestionItem]] = None


class AnswerSubmitRequest(BaseModel):
    question_id: int
    answer_text: str


class InterviewEvaluationResponse(BaseModel):
    id: str
    target_role: str
    status: str
    created_at: Optional[str] = None
    ai_provider: Optional[str] = None
    overall_score: float
    communication_score: float
    technical_score: float
    problem_solving_score: float
    confidence_score: float
    clarity_score: float
    domain_score: float
    strengths: List[str]
    weaknesses: List[str]
    questions: List[QuestionItem]

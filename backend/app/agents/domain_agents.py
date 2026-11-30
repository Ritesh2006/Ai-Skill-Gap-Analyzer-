from typing import Dict, Any
from app.ai.tools.registry import tool_registry
from app.services.interview_service import interview_ai_service


class ProfileAgent:
    async def process(self, context: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "agent": "Profile Agent",
            "target_role": context.get("target_role"),
            "skills_count": len(context.get("current_skills") or []),
            "career_readiness": context.get("readiness_score"),
        }


class ResumeAgent:
    async def process(self, context: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "agent": "Resume Agent",
            "ats_score": context.get("ats_score"),
            "extracted_skills": context.get("current_skills") or [],
        }


class CareerAgent:
    async def process(self, context: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "agent": "Career Agent",
            "target_role": context.get("target_role"),
        }


class SkillGapAgent:
    async def process(self, context: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "agent": "Skill Gap Agent",
            "target_role": context.get("target_role"),
            "current_skills": context.get("current_skills") or [],
        }


class JobAgent:
    async def process(self, context: Dict[str, Any]) -> Dict[str, Any]:
        target = context.get("target_role", "")
        jobs = await tool_registry.execute_tool("search_jobs", query=target)
        matched = jobs.get("result", []) if isinstance(jobs, dict) else []
        return {
            "agent": "Job Agent",
            "matched_jobs": matched,
            "total_matches": len(matched),
        }


class LearningAgent:
    async def process(self, context: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "agent": "Learning Agent",
            "target_role": context.get("target_role"),
        }


class InterviewAgent:
    async def process(self, context: Dict[str, Any]) -> Dict[str, Any]:
        target_role = context.get("target_role") or "Software Engineer"
        generated = await interview_ai_service.generate_questions(
            target_role=target_role,
            num_questions=3,
            user_skills=context.get("current_skills") or [],
        )
        return {
            "agent": "Interview Agent",
            "interview_state": "Ready",
            "ai_provider": generated.ai_provider,
            "generated_questions": [q.text for q in generated.questions],
        }


class MarketAgent:
    async def process(self, context: Dict[str, Any]) -> Dict[str, Any]:
        target = context.get("target_role", "")
        jobs = await tool_registry.execute_tool("search_jobs", query=target)
        return {
            "agent": "Market Agent",
            "live_postings_sampled": len(jobs.get("result", []) if isinstance(jobs, dict) else []),
        }


class ResumeImprovementAgent:
    async def process(self, context: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "agent": "Resume Improvement Agent",
            "target_role": context.get("target_role"),
        }

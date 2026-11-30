import uuid
from datetime import datetime, timezone
from typing import Dict, Any
from app.integrations.llm import get_command_center_llama_provider
from app.core.domain_knowledge import WEBSITE_DOMAIN_KNOWLEDGE_PROMPT
from app.core.persistent_store import storage
from app.agents.domain_agents import (
    ProfileAgent,
    InterviewAgent,
    JobAgent,
)


class OrchestratorAgent:
    def __init__(self):
        self.profile_agent = ProfileAgent()
        self.interview_agent = InterviewAgent()
        self.job_agent = JobAgent()
        self.llama_provider = get_command_center_llama_provider()

    async def execute(self, prompt: str, user_context: Dict[str, Any]) -> Dict[str, Any]:
        prompt_lower = prompt.lower()
        traces = []
        executed_agents = []

        target_role = user_context.get("target_role", "Software Engineer")
        system_context = f"{WEBSITE_DOMAIN_KNOWLEDGE_PROMPT}\nTarget Role: {target_role}"

        llm_response = await self.llama_provider.generate_text(
            prompt=prompt,
            system_prompt=system_context,
        )
        meta = dict(self.llama_provider.last_metadata or {})
        provider_label = f"{meta.get('provider', 'Llama 3')} ({meta.get('model', 'live')})"

        storage.record_trace({
            "id": f"tr-{uuid.uuid4().hex[:8]}",
            "agentName": f"{provider_label} Command Center",
            "provider": meta.get("provider", "AI Engine"),
            "model": meta.get("model", ""),
            "user": str(user_context.get("user_email") or "Candidate"),
            "task": f"Command: {prompt[:80]}",
            "status": "SUCCESS",
            "latency_ms": meta.get("latency_ms", 0),
            "latency": f"{meta.get('latency_ms', 0)}ms",
            "tokens_count": meta.get("tokens", 0),
            "tokens": f"{meta.get('tokens', 0)} tokens" if meta.get("tokens") else "live",
            "timestamp": datetime.now(timezone.utc).isoformat(),
        })

        if "job" in prompt_lower or "career" in prompt_lower or "role" in prompt_lower:
            await self.profile_agent.process(user_context)
            await self.job_agent.process(user_context)
            executed_agents.extend([provider_label, "Profile Agent", "Job Agent"])
            traces.append({"agent_name": provider_label, "status": "SUCCESS", "input": prompt, "output": llm_response})
        elif "interview" in prompt_lower or "question" in prompt_lower:
            executed_agents.extend([provider_label, "Interview Agent"])
            traces.append({"agent_name": provider_label, "status": "SUCCESS", "input": prompt, "output": llm_response})
        else:
            executed_agents.extend([provider_label])
            traces.append({"agent_name": provider_label, "status": "SUCCESS", "input": prompt, "output": llm_response})

        return {
            "response": llm_response,
            "agents_executed": executed_agents,
            "agent_traces": traces,
            "context_updates": {
                "last_query": prompt,
                "target_role": target_role,
                "provider": provider_label,
            },
        }


orchestrator = OrchestratorAgent()

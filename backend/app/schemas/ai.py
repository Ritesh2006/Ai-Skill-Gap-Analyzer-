from pydantic import BaseModel
from typing import List, Dict, Any, Optional

class AICommandRequest(BaseModel):
    prompt: str
    context: Optional[Dict[str, Any]] = None

class AgentTraceItem(BaseModel):
    agent_name: str
    status: str
    input: str
    output: str

class AICommandResponse(BaseModel):
    response: str
    agents_executed: List[str]
    agent_traces: List[AgentTraceItem]
    context_updates: Dict[str, Any]

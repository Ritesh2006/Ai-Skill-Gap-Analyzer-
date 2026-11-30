from app.integrations.llm.base import LLMProvider
from app.integrations.llm.gemini_provider import GeminiFreeProvider
from app.integrations.llm.llama_provider import Llama3Provider
from app.core.config import settings

def get_roadmap_gemini_provider() -> LLMProvider:
    """Uses Google Gemini API for learning roadmaps, YouTube resources & docs links"""
    return GeminiFreeProvider()

def get_resume_gemini_provider() -> LLMProvider:
    """Uses Google Gemini API for ATS score checking & resume generation"""
    return GeminiFreeProvider()

def get_command_center_llama_provider() -> LLMProvider:
    """Uses Llama 3 / Ollama API for AI Command Center & multi-agent execution"""
    return Llama3Provider()

def get_llm_provider() -> LLMProvider:
    provider = settings.LLM_PROVIDER.lower()
    if provider in ["llama", "llama3", "groq", "together"]:
        return Llama3Provider()
    elif provider == "gemini":
        return GeminiFreeProvider()
    return Llama3Provider()

import time
import httpx
from typing import Dict, Any, Optional, List
from app.integrations.llm.base import LLMProvider
from app.integrations.llm.gemini_provider import GeminiFreeProvider, extract_json_payload
from app.core.config import settings
from app.core.domain_knowledge import WEBSITE_DOMAIN_KNOWLEDGE_PROMPT


class Llama3Provider(LLMProvider):
    """
    Live Llama 3 / OpenAI-Compatible & Ollama LLM Provider.
    Tries:
      1. Remote OpenAI-compatible Llama 3 API (Groq, Together, OpenRouter, etc.)
      2. Local Ollama instance (http://localhost:11434) when a model is pulled
      3. Google Gemini API fallback when Llama 3 endpoint/key is inactive
    Raises RuntimeError if no live AI backend is reachable (never returns static mock text).
    """

    def __init__(self):
        self.api_key = (settings.LLAMA_API_KEY or "").strip()
        self.base_url = (settings.LLAMA_BASE_URL or "https://api.groq.com/openai/v1").rstrip("/")
        self.model = settings.LLAMA_MODEL or "llama-3.3-70b-versatile"
        self.gemini_fallback = GeminiFreeProvider()
        self.last_metadata: Dict[str, Any] = {}

    async def _try_remote_llama(
        self, prompt: str, full_system: str, temperature: float, json_mode: bool
    ) -> Optional[str]:
        if not self.api_key or "your_" in self.api_key:
            return None

        url = f"{self.base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }
        body: Dict[str, Any] = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": full_system},
                {"role": "user", "content": prompt},
            ],
            "temperature": temperature,
        }
        if json_mode:
            body["response_format"] = {"type": "json_object"}

        started = time.perf_counter()
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.post(url, headers=headers, json=body)
            if response.status_code == 200:
                data = response.json()
                choices = data.get("choices", [])
                if choices and "message" in choices[0]:
                    usage = data.get("usage", {})
                    self.last_metadata = {
                        "provider": "Llama 3",
                        "model": data.get("model", self.model),
                        "latency_ms": round((time.perf_counter() - started) * 1000),
                        "tokens": usage.get("total_tokens", 0),
                    }
                    return choices[0]["message"].get("content", "")
        return None

    async def _try_local_ollama(
        self, prompt: str, full_system: str, temperature: float, json_mode: bool
    ) -> Optional[str]:
        started = time.perf_counter()
        async with httpx.AsyncClient(timeout=4.0) as tags_client:
            tags_resp = await tags_client.get("http://localhost:11434/api/tags")
            if tags_resp.status_code != 200:
                return None
            models = tags_resp.json().get("models", [])
            if not models:
                return None
            llama_models = [m["name"] for m in models if "llama" in m.get("name", "").lower()]
            chosen = llama_models[0] if llama_models else models[0]["name"]

        body: Dict[str, Any] = {
            "model": chosen,
            "stream": False,
            "messages": [
                {"role": "system", "content": full_system},
                {"role": "user", "content": prompt},
            ],
            "options": {"temperature": temperature},
        }
        if json_mode:
            body["format"] = "json"

        async with httpx.AsyncClient(timeout=45.0) as client:
            chat_resp = await client.post("http://localhost:11434/api/chat", json=body)
            if chat_resp.status_code == 200:
                data = chat_resp.json()
                content = (data.get("message") or {}).get("content", "")
                if content:
                    self.last_metadata = {
                        "provider": "Llama 3 (Ollama)",
                        "model": chosen,
                        "latency_ms": round((time.perf_counter() - started) * 1000),
                        "tokens": data.get("eval_count", 0) + data.get("prompt_eval_count", 0),
                    }
                    return content
        return None

    async def generate_text(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        temperature: float = 0.7,
        json_mode: bool = False,
    ) -> str:
        full_system = f"{WEBSITE_DOMAIN_KNOWLEDGE_PROMPT}\n\nTask Context: {system_prompt or ''}".strip()
        errors: List[str] = []

        # 1. Remote Llama 3 (Groq / OpenAI-compatible)
        try:
            res = await self._try_remote_llama(prompt, full_system, temperature, json_mode)
            if res:
                return res
            errors.append("Remote Llama API returned non-200 or empty")
        except Exception as exc:
            errors.append(f"Remote Llama: {type(exc).__name__}")

        # 2. Local Ollama Llama 3 if installed
        try:
            res = await self._try_local_ollama(prompt, full_system, temperature, json_mode)
            if res:
                return res
        except Exception:
            pass

        # 3. Seamless Google Gemini API fallback
        try:
            res = await self.gemini_fallback.generate_text(
                prompt,
                system_prompt=system_prompt,
                temperature=temperature,
                json_mode=json_mode,
            )
            self.last_metadata = dict(self.gemini_fallback.last_metadata)
            return res
        except Exception as exc:
            errors.append(f"Gemini fallback: {exc}")

        raise RuntimeError(f"All configured LLM providers failed ({'; '.join(errors)})")

    async def generate_json(
        self,
        prompt: str,
        schema: Optional[Dict[str, Any]] = None,
        system_prompt: Optional[str] = None,
        temperature: float = 0.55,
    ) -> Any:
        json_instruction = (
            f"{prompt}\n\n"
            "CRITICAL INSTRUCTION: Return ONLY valid JSON without markdown code fences or commentary."
        )
        text = await self.generate_text(
            json_instruction,
            system_prompt=system_prompt,
            temperature=temperature,
            json_mode=True,
        )
        return extract_json_payload(text)

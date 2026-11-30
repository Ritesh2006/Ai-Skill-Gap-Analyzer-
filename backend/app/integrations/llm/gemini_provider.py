import re
import json
import time
import httpx
from typing import Dict, Any, Optional, List
from app.integrations.llm.base import LLMProvider
from app.core.config import settings
from app.core.domain_knowledge import WEBSITE_DOMAIN_KNOWLEDGE_PROMPT


def extract_json_payload(raw_text: str) -> Any:
    """Extracts and parses a JSON object or array from raw LLM text."""
    clean_text = (raw_text or "").strip()
    if clean_text.startswith("```json"):
        clean_text = clean_text[7:]
    elif clean_text.startswith("```"):
        clean_text = clean_text[3:]
    if clean_text.endswith("```"):
        clean_text = clean_text[:-3]
    clean_text = clean_text.strip()

    try:
        return json.loads(clean_text)
    except Exception:
        match = re.search(r"(\{[\s\S]*\}|\[[\s\S]*\])", clean_text)
        if match:
            return json.loads(match.group(1))
        raise ValueError(f"Model response was not valid JSON: {clean_text[:180]}")


class GeminiFreeProvider(LLMProvider):
    """
    Google Gemini API Provider using verified live Gemini Flash-Lite / Flash endpoints.
    Supports structured JSON mode and accurate token/latency metadata.
    """

    def __init__(self):
        self.api_key = (settings.GEMINI_API_KEY or "").strip()
        self.candidate_models: List[str] = [
            "models/gemini-flash-lite-latest",
            "models/gemini-flash-latest",
            "models/gemini-2.5-flash-lite",
            "models/gemini-2.5-flash",
        ]
        self.last_metadata: Dict[str, Any] = {}

    async def generate_text(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        temperature: float = 0.7,
        json_mode: bool = False,
    ) -> str:
        if not self.api_key or "your_" in self.api_key:
            raise RuntimeError("GEMINI_API_KEY is not configured.")

        full_system = f"{WEBSITE_DOMAIN_KNOWLEDGE_PROMPT}\n\nTask Context: {system_prompt or ''}".strip()
        payload: Dict[str, Any] = {
            "systemInstruction": {"parts": [{"text": full_system}]},
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": 4096,
            },
        }
        if json_mode:
            payload["generationConfig"]["responseMimeType"] = "application/json"

        errors: List[str] = []
        started = time.perf_counter()

        async with httpx.AsyncClient(timeout=25.0) as client:
            for model_path in self.candidate_models:
                try:
                    url = f"https://generativelanguage.googleapis.com/v1beta/{model_path}:generateContent?key={self.api_key}"
                    response = await client.post(url, json=payload)
                    if response.status_code == 200:
                        data = response.json()
                        candidates = data.get("candidates", [])
                        if candidates and "content" in candidates[0]:
                            parts = candidates[0]["content"].get("parts", [])
                            if parts and "text" in parts[0]:
                                usage = data.get("usageMetadata", {})
                                self.last_metadata = {
                                    "provider": "Google Gemini",
                                    "model": model_path.replace("models/", ""),
                                    "latency_ms": round((time.perf_counter() - started) * 1000),
                                    "tokens": usage.get("totalTokenCount", 0),
                                }
                                return parts[0]["text"]
                    errors.append(f"{model_path}: HTTP {response.status_code}")
                except Exception as exc:
                    errors.append(f"{model_path}: {type(exc).__name__}")
                    continue

        raise RuntimeError(f"Google Gemini API request failed ({'; '.join(errors)})")

    async def generate_json(
        self,
        prompt: str,
        schema: Optional[Dict[str, Any]] = None,
        system_prompt: Optional[str] = None,
        temperature: float = 0.55,
    ) -> Any:
        json_instruction = (
            f"{prompt}\n\n"
            "CRITICAL INSTRUCTION: Output strictly valid JSON only. "
            "Do NOT wrap the output in markdown backticks or conversational prose."
        )
        text = await self.generate_text(
            json_instruction,
            system_prompt=system_prompt,
            temperature=temperature,
            json_mode=True,
        )
        return extract_json_payload(text)

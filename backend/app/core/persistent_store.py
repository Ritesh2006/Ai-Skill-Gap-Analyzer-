import json
import logging
import os
import tempfile
from pathlib import Path
from typing import Dict, Any, Optional, List

logger = logging.getLogger("uvicorn.error")


def _resolve_data_dir() -> Path:
    default_dir = Path(__file__).resolve().parent.parent / "data"
    if os.getenv("VERCEL") or os.getenv("VERCEL_ENV"):
        tmp_dir = Path(tempfile.gettempdir()) / "ai_career_navigator_data"
        tmp_dir.mkdir(parents=True, exist_ok=True)
        return tmp_dir
    try:
        default_dir.mkdir(parents=True, exist_ok=True)
        probe = default_dir / ".write_probe"
        probe.touch()
        probe.unlink(missing_ok=True)
        return default_dir
    except OSError:
        tmp_dir = Path(tempfile.gettempdir()) / "ai_career_navigator_data"
        tmp_dir.mkdir(parents=True, exist_ok=True)
        return tmp_dir


DATA_DIR = _resolve_data_dir()
LOCAL_DB_FILE = DATA_DIR / "local_storage.json"

DEFAULT_STRUCTURE: Dict[str, Any] = {
    "users": {},
    "user_profiles": {},
    "resumes": {},
    "interviews": {},
    "roadmaps": {},
    "mindmaps": {},
    "careers": {},
    "skill_gaps": {},
    "agent_traces": [],
}


class PersistentStorage:
    def __init__(self):
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        self.file_path = LOCAL_DB_FILE
        self.data: Dict[str, Any] = {k: (list(v) if isinstance(v, list) else dict(v)) for k, v in DEFAULT_STRUCTURE.items()}
        self._load()

    def _load(self):
        if self.file_path.exists():
            try:
                with open(self.file_path, "r", encoding="utf-8") as f:
                    content = json.load(f)
                    for k, default_val in DEFAULT_STRUCTURE.items():
                        val = content.get(k)
                        if isinstance(default_val, dict):
                            self.data[k] = val if isinstance(val, dict) else {}
                        else:
                            self.data[k] = val if isinstance(val, list) else []
                    logger.info(
                        "[PersistentStorage] Loaded %d users, %d profiles from disk.",
                        len(self.data["users"]),
                        len(self.data["user_profiles"]),
                    )
            except Exception as e:
                logger.warning(f"[PersistentStorage] Notice while loading local db: {e}")

    def _save(self):
        try:
            with open(self.file_path, "w", encoding="utf-8") as f:
                json.dump(self.data, f, indent=2)
        except Exception as e:
            logger.error(f"[PersistentStorage] Error saving local db: {e}")

    # Users
    def get_user_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        return self.data["users"].get(email.lower().strip())

    def save_user(self, user_dict: Dict[str, Any]):
        email = user_dict.get("email", "").lower().strip()
        if email:
            self.data["users"][email] = user_dict
            self._save()

    # User Profiles
    def get_profile_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        return self.data["user_profiles"].get(email.lower().strip())

    def save_profile(self, email: str, profile_dict: Dict[str, Any]):
        key = email.lower().strip()
        if key:
            self.data["user_profiles"][key] = profile_dict
            self._save()

    def get_all_users(self) -> List[Dict[str, Any]]:
        return list(self.data["users"].values())

    def get_all_profiles(self) -> List[Dict[str, Any]]:
        return list(self.data["user_profiles"].values())

    # Resumes
    def save_resume(self, user_key: str, resume_dict: Dict[str, Any]):
        k = (user_key or "default_user").lower().strip()
        self.data["resumes"][k] = resume_dict
        self._save()

    def get_resume(self, user_key: str) -> Optional[Dict[str, Any]]:
        k = (user_key or "default_user").lower().strip()
        return self.data["resumes"].get(k)

    # Interviews (list per user, newest last)
    def save_interview(self, user_key: str, interview_dict: Dict[str, Any]):
        k = (user_key or "default_user").lower().strip()
        lst = self.data["interviews"].setdefault(k, [])
        lst.append(interview_dict)
        if len(lst) > 30:
            self.data["interviews"][k] = lst[-30:]
        self._save()

    def get_latest_interview(self, user_key: str) -> Optional[Dict[str, Any]]:
        k = (user_key or "default_user").lower().strip()
        lst = self.data["interviews"].get(k, [])
        return lst[-1] if lst else None

    def get_all_interviews(self, user_key: str) -> List[Dict[str, Any]]:
        k = (user_key or "default_user").lower().strip()
        return list(self.data["interviews"].get(k, []))

    def count_interviews(self) -> int:
        return sum(len(v) for v in self.data["interviews"].values())

    # Mind Maps & Roadmaps
    def save_mindmap(self, role_key: str, mm_dict: Dict[str, Any]):
        k = role_key.lower().strip()
        self.data["mindmaps"][k] = mm_dict
        self._save()

    def get_mindmap(self, role_key: str) -> Optional[Dict[str, Any]]:
        k = role_key.lower().strip()
        return self.data["mindmaps"].get(k)

    # Careers & Skill Gaps cache (keyed per user+role)
    def save_careers(self, key: str, items: List[Dict[str, Any]]):
        self.data["careers"][key.lower().strip()] = items
        self._save()

    def get_careers(self, key: str) -> Optional[List[Dict[str, Any]]]:
        return self.data["careers"].get(key.lower().strip())

    def save_skill_gap(self, key: str, sg_dict: Dict[str, Any]):
        self.data["skill_gaps"][key.lower().strip()] = sg_dict
        self._save()

    def get_skill_gap(self, key: str) -> Optional[Dict[str, Any]]:
        return self.data["skill_gaps"].get(key.lower().strip())

    # Real Agent / LLM Telemetry Traces
    def record_trace(self, trace: Dict[str, Any]):
        traces = self.data["agent_traces"]
        traces.insert(0, trace)
        if len(traces) > 100:
            self.data["agent_traces"] = traces[:100]
        self._save()

    def get_traces(self, limit: int = 50) -> List[Dict[str, Any]]:
        return list(self.data["agent_traces"][:limit])


storage = PersistentStorage()

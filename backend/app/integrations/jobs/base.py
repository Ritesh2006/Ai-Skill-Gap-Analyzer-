from abc import ABC, abstractmethod
from typing import List, Dict, Any

class JobProvider(ABC):
    @abstractmethod
    async def search_jobs(self, query: str, location: str = "Remote") -> List[Dict[str, Any]]:
        pass

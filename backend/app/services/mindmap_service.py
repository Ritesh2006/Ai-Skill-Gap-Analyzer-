import uuid
import urllib.parse
from datetime import datetime, timezone
from typing import List, Optional
from app.integrations.llm.gateway import run_live_json_task
from app.schemas.roadmap import MindMapResponse, MindMapBranch, MindMapSubNode, MindMapResource
from app.core.database import get_database
from app.core.persistent_store import storage

DOCS_MAPPING = {
    "python": "https://docs.python.org/3/tutorial/",
    "pandas": "https://pandas.pydata.org/docs/user_guide/index.html",
    "numpy": "https://numpy.org/doc/stable/user/absolute_beginners.html",
    "sql": "https://www.postgresql.org/docs/current/tutorial.html",
    "postgres": "https://www.postgresql.org/docs/current/tutorial.html",
    "pytorch": "https://pytorch.org/tutorials/",
    "tensorflow": "https://www.tensorflow.org/tutorials",
    "keras": "https://keras.io/guides/",
    "scikit": "https://scikit-learn.org/stable/tutorial/index.html",
    "xgboost": "https://xgboost.readthedocs.io/en/stable/tutorials/index.html",
    "fastapi": "https://fastapi.tiangolo.com/tutorial/",
    "docker": "https://docs.docker.com/get-started/",
    "kubernetes": "https://kubernetes.io/docs/tutorials/",
    "k8s": "https://kubernetes.io/docs/tutorials/",
    "langchain": "https://python.langchain.com/docs/get_started/introduction",
    "rag": "https://huggingface.co/learn/deep-rl-course/unit1/introduction",
    "hugging": "https://huggingface.co/docs",
    "transformer": "https://huggingface.co/docs/transformers/index",
    "llm": "https://huggingface.co/docs",
    "react": "https://react.dev/learn",
    "next": "https://nextjs.org/docs",
    "javascript": "https://developer.mozilla.org/en-US/docs/Web/JavaScript",
    "rust": "https://doc.rust-lang.org/book/",
    "aws": "https://docs.aws.amazon.com/",
    "azure": "https://learn.microsoft.com/en-us/azure/",
    "gcp": "https://cloud.google.com/docs",
    "git": "https://git-scm.com/doc",
    "linux": "https://www.kernel.org/doc/html/latest/",
    "security": "https://owasp.org/www-project-top-ten/",
}


def resolve_resource_url(subtopic: str, res_name: str, res_type: str, raw_url: Optional[str] = None) -> str:
    sub_lower = (subtopic + " " + res_name).lower()
    if raw_url and raw_url.startswith("http") and "example.com" not in raw_url and "#" not in raw_url:
        return raw_url

    if res_type == "Video":
        encoded_query = urllib.parse.quote_plus(f"{subtopic} full course tutorial")
        return f"https://www.youtube.com/results?search_query={encoded_query}"
    elif res_type == "Lab":
        encoded_query = urllib.parse.quote_plus(f"{subtopic} tutorial project")
        return f"https://github.com/search?q={encoded_query}&type=repositories"
    else:
        for key, doc_url in DOCS_MAPPING.items():
            if key in sub_lower:
                return doc_url
        encoded_query = urllib.parse.quote_plus(subtopic)
        return f"https://devdocs.io/#q={encoded_query}"


BRANCH_STYLES = [
    {
        "id": "b1",
        "side": "left",
        "stepNumber": "01",
        "colorHex": "#EF4444",
        "bgGradient": "from-rose-500 to-red-600",
        "pillColor": "bg-rose-500 text-white",
        "subColor": "border-rose-400/40 text-rose-600 dark:text-rose-400",
        "iconName": "Code",
    },
    {
        "id": "b2",
        "side": "left",
        "stepNumber": "02",
        "colorHex": "#06B6D4",
        "bgGradient": "from-cyan-500 to-blue-600",
        "pillColor": "bg-cyan-500 text-white",
        "subColor": "border-cyan-400/40 text-cyan-600 dark:text-cyan-400",
        "iconName": "Database",
    },
    {
        "id": "b3",
        "side": "left",
        "stepNumber": "03",
        "colorHex": "#3B82F6",
        "bgGradient": "from-blue-600 to-indigo-700",
        "pillColor": "bg-blue-600 text-white",
        "subColor": "border-blue-400/40 text-blue-600 dark:text-blue-400",
        "iconName": "Cpu",
    },
    {
        "id": "b4",
        "side": "right",
        "stepNumber": "04",
        "colorHex": "#10B981",
        "bgGradient": "from-emerald-500 to-teal-600",
        "pillColor": "bg-emerald-500 text-white",
        "subColor": "border-emerald-400/40 text-emerald-600 dark:text-emerald-400",
        "iconName": "Brain",
    },
    {
        "id": "b5",
        "side": "right",
        "stepNumber": "05",
        "colorHex": "#8B5CF6",
        "bgGradient": "from-purple-600 to-indigo-600",
        "pillColor": "bg-purple-600 text-white",
        "subColor": "border-purple-400/40 text-purple-600 dark:text-purple-400",
        "iconName": "Sparkles",
    },
    {
        "id": "b6",
        "side": "right",
        "stepNumber": "06",
        "colorHex": "#F59E0B",
        "bgGradient": "from-amber-500 to-orange-600",
        "pillColor": "bg-amber-500 text-white",
        "subColor": "border-amber-400/40 text-amber-600 dark:text-amber-400",
        "iconName": "Rocket",
    },
]


class MindMapService:
    async def generate_mindmap(self, target_role: str, custom_topic: Optional[str] = None) -> MindMapResponse:
        active_role = (custom_topic or target_role).strip()
        timestamp_now = datetime.now(timezone.utc).isoformat()
        unique_id = f"mm-{uuid.uuid4().hex[:10]}"

        prompt = f"""
You are a Principal Curriculum Architect and Technical Career Coach.
Generate a comprehensive, cutting-edge 6-Branch Radial Mind Map for: '{active_role}'.

Structure Requirements:
1. Provide exactly 6 progressive branches from foundational skills to production mastery:
   - Branch 1 (Step 01): Core Foundations & Languages
   - Branch 2 (Step 02): Data, Tooling, & Architectural Pipelines
   - Branch 3 (Step 03): Core Engineering & Framework Specialization
   - Branch 4 (Step 04): Advanced Systems, Deep Tech, & Optimization
   - Branch 5 (Step 05): Modern AI, Next-Gen Tools, & Best Practices
   - Branch 6 (Step 06): Production Engineering, Cloud Architecture, & Scale

2. Each branch MUST have:
   - "title": Concrete modern stage title specific to '{active_role}'
   - "subNodes": Exactly 3 detailed sub-nodes (`title`, 1-sentence `description`, `estimatedHours` 10-35).

Return strictly this JSON schema:
{{
  "title": "{active_role} Mastery Mind Map",
  "summary": "Brief 1-2 sentence executive overview of this career learning journey.",
  "branches": [
    {{
      "title": "Branch Title",
      "subNodes": [
        {{
          "title": "Subtopic Title",
          "description": "Practical description",
          "estimatedHours": 18
        }}
      ]
    }}
  ]
}}
"""
        raw_result, meta = await run_live_json_task(
            agent_name="Gemini Mind Map Agent",
            task_label=f"Synthesized 6-branch Mind Map for '{active_role}'",
            prompt=prompt,
            system_prompt=f"Curriculum Architect ({active_role})",
            preferred_provider="gemini",
            temperature=0.6,
        )

        gemini_branches = raw_result.get("branches", []) if isinstance(raw_result, dict) else []
        if not isinstance(gemini_branches, list) or len(gemini_branches) < 3:
            raise ValueError("Live AI failed to generate valid Mind Map branches.")

        branches: List[MindMapBranch] = []
        for idx, b_data in enumerate(gemini_branches[:6]):
            style = BRANCH_STYLES[idx] if idx < len(BRANCH_STYLES) else BRANCH_STYLES[-1]
            sub_nodes: List[MindMapSubNode] = []

            raw_subs = b_data.get("subNodes", [])
            for s_idx, s_data in enumerate(raw_subs[:3]):
                sub_title = str(s_data.get("title", f"Topic {s_idx + 1}")).strip()
                resources = [
                    MindMapResource(
                        name=f"{sub_title} — Video Tutorial",
                        type="Video",
                        url=resolve_resource_url(sub_title, "YouTube Tutorial", "Video"),
                    ),
                    MindMapResource(
                        name=f"{sub_title} — Official Documentation",
                        type="Docs",
                        url=resolve_resource_url(sub_title, "Documentation", "Docs"),
                    ),
                    MindMapResource(
                        name=f"{sub_title} — Lab & GitHub Projects",
                        type="Lab",
                        url=resolve_resource_url(sub_title, "Code Lab", "Lab"),
                    ),
                ]

                sub_nodes.append(
                    MindMapSubNode(
                        id=f"{style['id']}_s{s_idx + 1}",
                        number=f"0{s_idx + 1}",
                        title=sub_title,
                        description=str(s_data.get("description", "")).strip(),
                        estimatedHours=int(s_data.get("estimatedHours", 16)),
                        resources=resources,
                    )
                )

            branches.append(
                MindMapBranch(
                    id=style["id"],
                    side=style["side"],
                    stepNumber=style["stepNumber"],
                    title=str(b_data.get("title", f"Stage {style['stepNumber']}")).strip(),
                    colorHex=style["colorHex"],
                    bgGradient=style["bgGradient"],
                    pillColor=style["pillColor"],
                    subColor=style["subColor"],
                    iconName=style["iconName"],
                    subNodes=sub_nodes,
                )
            )

        total_hours = sum(sum(sub.estimatedHours for sub in b.subNodes) for b in branches)

        response = MindMapResponse(
            id=unique_id,
            target_role=active_role,
            title=str(raw_result.get("title", f"{active_role} Mastery Mind Map")),
            summary=str(raw_result.get("summary", f"Live AI learning pathway for {active_role}.")),
            total_estimated_hours=total_hours,
            branches=branches,
            created_at=timestamp_now,
            ai_provider=f"{meta.get('provider', 'Google Gemini')} ({meta.get('model', 'gemini-flash-lite-latest')})",
            model_version=str(meta.get("model", "gemini-flash-lite-latest")),
        )

        storage.save_mindmap(active_role, response.dict())
        try:
            db = get_database()
            if db is not None:
                await db.mindmaps.update_one(
                    {"target_role": active_role},
                    {"$set": response.dict()},
                    upsert=True,
                )
        except Exception as e:
            print(f"[mindmap_service] MongoDB notice: {e}")

        return response


mindmap_service = MindMapService()

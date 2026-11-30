from typing import Callable, Dict, Any, List

class ToolRegistry:
    def __init__(self):
        self._tools: Dict[str, Dict[str, Any]] = {}

    def register_tool(self, name: str, description: str, input_schema: Dict[str, Any], func: Callable):
        self._tools[name] = {
            "name": name,
            "description": description,
            "input_schema": input_schema,
            "func": func
        }

    async def execute_tool(self, name: str, **kwargs) -> Dict[str, Any]:
        if name not in self._tools:
            return {"error": f"Tool '{name}' not found in registry."}
        tool = self._tools[name]
        try:
            result = await tool["func"](**kwargs)
            return {"success": True, "result": result}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def list_tools(self) -> List[Dict[str, Any]]:
        return [
            {"name": v["name"], "description": v["description"], "schema": v["input_schema"]}
            for v in self._tools.values()
        ]

tool_registry = ToolRegistry()

import inspect
from typing import Callable, Dict, Any, List, Optional
import logging

logger = logging.getLogger("ide.tools")

class ToolRegistry:
    def __init__(self):
        self._tools: Dict[str, Callable] = {}
        self._schemas: Dict[str, Any] = {}
        
    def register(self, func: Callable):
        """Decorator to register a function as a tool"""
        name = func.__name__
        doc = func.__doc__ or "No description provided."
        
        # Basic schema generation (can be improved with Pydantic)
        sig = inspect.signature(func)
        params = {}
        required = []
        
        for param_name, param in sig.parameters.items():
            param_type = "string" # Default
            if param.annotation == int: param_type = "integer"
            elif param.annotation == bool: param_type = "boolean"
            
            params[param_name] = {
                "type": param_type,
                "description": f"Parameter {param_name}"
            }
            if param.default == inspect.Parameter.empty:
                required.append(param_name)
                
        schema = {
            "name": name,
            "description": doc,
            "parameters": {
                "type": "object",
                "properties": params,
                "required": required
            }
        }
        
        self._tools[name] = func
        self._schemas[name] = schema
        logger.info(f"Registered tool: {name}")
        return func

    def get_tool(self, name: str) -> Optional[Callable]:
        return self._tools.get(name)
        
    def get_all_schemas(self) -> List[Dict[str, Any]]:
        return list(self._schemas.values())
        
    def get_tools_map(self) -> Dict[str, Callable]:
        return self._tools

# Global Registry
registry = ToolRegistry()

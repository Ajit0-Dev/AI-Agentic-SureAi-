from abc import ABC, abstractmethod
from typing import Dict, Any, List, Optional

class LLMProvider(ABC):
    """Abstract base class for LLM providers"""
    
    def __init__(self, api_key: str, model_name: str):
        self.api_key = api_key
        self.model_name = model_name

    @abstractmethod
    async def generate_code(self, prompt: str, max_tokens: int = 4000, temperature: float = 0.7, output_json: bool = False) -> Dict[str, Any]:
        """Generate code based on a prompt"""
        pass


        
    @abstractmethod
    async def chat(self, message: str, context: str = "") -> Dict[str, Any]:
        """Chat with the LLM"""
        pass

    @abstractmethod
    async def generate_content(self, prompt: str, tools: Optional[List[Dict[str, Any]]] = None) -> Dict[str, Any]:
        """Generate content with optional tools support"""
        pass

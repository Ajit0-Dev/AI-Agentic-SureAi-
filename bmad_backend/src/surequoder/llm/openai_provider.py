from typing import Dict, Any, List, Optional
import os
import json
import logging
from openai import AsyncOpenAI
from .llm_provider import LLMProvider

logger = logging.getLogger(__name__)

class OpenAIProvider(LLMProvider):
    """
    Provider for OpenAI-compatible APIs (OpenAI, Groq, Together, DeepSeek, etc.)
    """
    
    def __init__(self, api_key: str, model_name: str = "gpt-4o", base_url: str = None):
        """
        Initialize OpenAI provider
        
        Args:
            api_key: The API key for the service
            model_name: The model to use
            base_url: Optional base URL (required for Groq, Together, etc.)
        """
        self.api_key = api_key
        self.model_name = model_name
        self.base_url = base_url
        
        client_args = {"api_key": api_key}
        if base_url:
            client_args["base_url"] = base_url
            
        self.client = AsyncOpenAI(**client_args)

    async def generate_code(self, prompt: str, max_tokens: int = 4000, temperature: float = 0.7, output_json: bool = False) -> Dict[str, Any]:
        """Generate code based on a prompt"""
        try:
            kwargs = {
                "model": self.model_name,
                "messages": [
                    {"role": "system", "content": "You are an expert software developer. Write clean, efficient code." + (" Return valid JSON only." if output_json else "")},
                    {"role": "user", "content": prompt}
                ],
                "max_tokens": max_tokens,
                "temperature": temperature
            }
            
            if output_json:
                kwargs["response_format"] = {"type": "json_object"}
            
            response = await self.client.chat.completions.create(**kwargs)
            
            content = response.choices[0].message.content
            return {
                "success": True,
                "content": content,
                "model": self.model_name
            }
        except Exception as e:
            logger.error(f"OpenAI generate_code failed: {e}")
            return {"success": False, "error": str(e)}



    async def chat(self, message: str, history: List[Dict[str, str]] = None) -> Dict[str, Any]:
        """General chat interaction"""
        try:
            messages = []
            if history:
                for msg in history:
                    role = msg.get("role", "user")
                    # Map 'model' role to 'assistant' for OpenAI
                    if role == "model":
                        role = "assistant"
                    messages.append({"role": role, "content": msg.get("content", "")})
            
            messages.append({"role": "user", "content": message})
            
            response = await self.client.chat.completions.create(
                model=self.model_name,
                messages=messages,
                temperature=0.7
            )
            
            content = response.choices[0].message.content
            # Check for usage info if available (Groq provides this)
            usage = response.usage
            
            return {
                "success": True,
                "content": content,
                "model": self.model_name
            }
        except Exception as e:
            logger.error(f"OpenAI chat failed: {e}")
            return {"success": False, "error": str(e)}

    async def generate_content(self, prompt: str, tools: Optional[List[Dict[str, Any]]] = None) -> Dict[str, Any]:
        """Generate content with optional tools support"""
        try:
            messages = [{"role": "user", "content": prompt}]
            
            kwargs = {
                "model": self.model_name,
                "messages": messages,
                "temperature": 0.3
            }

            if tools:
                # Convert Gemini tools to OpenAI tools format
                openai_tools = []
                for tool in tools:
                    # Basic mapping. Adjust if schema differs significantly.
                    # Gemini: {'name': 'foo', 'description': 'bar', 'parameters': {...}}
                    # OpenAI: {'type': 'function', 'function': {'name': 'foo', 'description': 'bar', 'parameters': {...}}}
                    openai_tools.append({
                        "type": "function",
                        "function": {
                            "name": tool.get("name"),
                            "description": tool.get("description"),
                            "parameters": tool.get("parameters", {})
                        }
                    })
                kwargs["tools"] = openai_tools
                kwargs["tool_choice"] = "auto"

            response = await self.client.chat.completions.create(**kwargs)
            message = response.choices[0].message
            
            # Helper usage extraction
            usage = {}
            if response.usage:
                usage = {
                    "input_tokens": response.usage.prompt_tokens,
                    "output_tokens": response.usage.completion_tokens,
                    "total_tokens": response.usage.total_tokens
                }

            # Check for tool calls
            if message.tool_calls:
                tool_call = message.tool_calls[0] # Handle first tool call (MultiAgentSystem loop handles one at a time usually, or we can adapt)
                # We return the first one to keep logic simple/consistent with Gemini provider wrapper
                return {
                    "success": True,
                    "function_call": {
                        "name": tool_call.function.name,
                        "args": json.loads(tool_call.function.arguments)
                    },
                    "usage": usage,
                    "model": self.model_name
                }
            
            return {
                "success": True,
                "content": message.content,
                "usage": usage,
                "model": self.model_name
            }

        except Exception as e:
            logger.error(f"OpenAI generate_content failed: {e}")
            return {"success": False, "error": str(e)}

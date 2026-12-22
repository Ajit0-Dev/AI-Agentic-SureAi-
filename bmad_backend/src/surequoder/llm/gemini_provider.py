from .llm_provider import LLMProvider
from google import genai
from google.genai import types
import asyncio
import logging
from typing import Dict, Any, Optional, List
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type

logger = logging.getLogger(__name__)

class GeminiProvider(LLMProvider):
    """Gemini implementation of LLMProvider"""
    
    def __init__(self, api_key: str, model_name: str):
        super().__init__(api_key, model_name)
        self.client = genai.Client(api_key=api_key)
        
    @retry(
        retry=retry_if_exception_type(Exception),
        stop=stop_after_attempt(2),
        wait=wait_exponential(multiplier=1, min=2, max=10)
    )
    async def generate_code(self, prompt: str, max_tokens: int = 4000, temperature: float = 0.7, output_json: bool = False) -> Dict[str, Any]:
        print(f"\n\n ♊ Generating code with Gemini... Model: {self.model_name}")
        try:
            full_prompt = prompt
            
            config_params = {
                "temperature": temperature,
                "max_output_tokens": max_tokens
            }
            
            if output_json:
                config_params["response_mime_type"] = "application/json"
            
            response = await asyncio.to_thread(
                self.client.models.generate_content,
                model=self.model_name,
                contents=full_prompt,
                config=types.GenerateContentConfig(**config_params)
            )
            
            return self._process_response(response, self.model_name)
                
        except Exception as e:
            logger.error(f"Error calling Gemini API: {e}")
            return {"success": False, "error": str(e)}



    @retry(stop=stop_after_attempt(2), wait=wait_exponential(multiplier=1, min=2, max=10))
    async def chat(self, message: str, context: str = "", max_tokens: int = 4000) -> Dict[str, Any]:
        try:
            # Check for Python code execution request
            if "Execute this Python code" in message:
                return await self._execute_python_code(message, context)

            full_prompt = message
            if context:
                full_prompt += f"\n\nContext: {context}"
                
            response = await asyncio.to_thread(
                self.client.models.generate_content,
                model=self.model_name,
                contents=full_prompt,
                config=types.GenerateContentConfig(
                    temperature=0.3,
                    max_output_tokens=max_tokens
                )
            )
            return self._process_response(response, self.model_name)
        except Exception as e:
            logger.error(f"Error calling Gemini API for chat: {e}")
            return {"success": False, "error": str(e)}
            
    async def _execute_python_code(self, message: str, context: str) -> Dict[str, Any]:
        """Execute Python code using Gemini"""
        try:
            code_start = message.find(": ") + 2
            python_code = message[code_start:].strip()
            
            system_prompt = """You are a Python code execution assistant. Your role is to:
            - Execute Python code and return the result
            - Handle mathematical calculations (e.g., 5+5 should return 10)
            - Execute Python expressions and return their values
            - Provide clear, formatted output
            - If there's an error, explain what went wrong
            
            IMPORTANT: Return ONLY the result of the execution, formatted clearly."""
            
            full_prompt = f"{system_prompt}\n\nPython code to execute:\n{python_code}\n\nContext: {context}\n\nPlease execute this code and return the result:"
            
            response = await asyncio.to_thread(
                self.client.models.generate_content,
                model=self.model_name,
                contents=full_prompt,
                config=types.GenerateContentConfig(
                    temperature=0.1,
                    max_output_tokens=2000
                )
            )
            return self._process_response(response, self.model_name)
        except Exception as e:
            logger.error(f"Error executing Python code: {e}")
            return {"success": False, "error": str(e)}

    def _convert_tools(self, tools: List[Dict[str, Any]]) -> List[types.Tool]:
        """Convert OpenAI-style tool definitions to Gemini Tool objects"""
        function_declarations = []
        for tool in tools:
            # Create FunctionDeclaration for each tool
            # Only pass valid fields to avoid 'Extra inputs' error
            func_decl = types.FunctionDeclaration(
                name=tool.get("name"),
                description=tool.get("description"),
                parameters=tool.get("parameters")
            )
            function_declarations.append(func_decl)
            
        # Wrap in a single Tool object
        return [types.Tool(function_declarations=function_declarations)]

    async def generate_content(self, prompt: str, tools: Optional[List[Dict[str, Any]]] = None, max_tokens: int = 4000) -> Dict[str, Any]:
        """Generate content with optional tools support"""
        try:
            config = types.GenerateContentConfig(
                temperature=0.3,
                max_output_tokens=max_tokens, 
                tools=self._convert_tools(tools) if tools else None
            )
            
            response = await asyncio.to_thread(
                self.client.models.generate_content,
                model=self.model_name,
                contents=prompt,
                config=config
            )
            return self._process_response(response, self.model_name)
        except Exception as e:
            logger.error(f"Error calling Gemini API for generate_content: {e}")
            return {"success": False, "error": str(e)}

    def _process_response(self, response, model) -> Dict[str, Any]:
        """Helper to process Gemini response"""
        # Extract real token usage if available
        usage = {}
        if hasattr(response, 'usage_metadata') and response.usage_metadata:
            usage = {
                "input_tokens": getattr(response.usage_metadata, 'prompt_token_count', 0),
                "output_tokens": getattr(response.usage_metadata, 'candidates_token_count', 0),
                "total_tokens": getattr(response.usage_metadata, 'total_token_count', 0)
            }

        if hasattr(response, 'candidates') and response.candidates:
            candidate = response.candidates[0]
            
            # Check for safety filter blocks FIRST
            finish_reason = getattr(candidate, 'finish_reason', None)
            if finish_reason and finish_reason not in [types.FinishReason.STOP, types.FinishReason.MAX_TOKENS]:
                logger.warning(f"⚠️ Gemini response blocked or incomplete. Reason: {finish_reason}")
                return {
                    "success": False, 
                    "error": f"Model blocked the response or failed. Reason: {finish_reason}",
                    "finish_reason": str(finish_reason)
                }

            # Check for Function Calls
            if hasattr(candidate.content, 'parts'):
                for part in candidate.content.parts:
                    if hasattr(part, 'function_call') and part.function_call:
                        return {
                            "success": True,
                            "function_call": {
                                "name": part.function_call.name,
                                "args": dict(part.function_call.args)
                            },
                            "usage": usage,
                            "model": model
                        }
        
        # Fallback to text
        try:
            text = response.text
            if not text:
                return {"success": False, "error": "Model returned an empty response."}
            return {
                "success": True,
                "content": text,
                "usage": usage,
                "model": model
            }
        except Exception as e:
            # If we are here, text might be inaccessible because of safety (even if finish_reason check missed it somehow)
            # or some other internal API structure issue.
            logger.error(f"Error extracting text from Gemini response: {e}")
            return {
                "success": False,
                "error": f"No content generated or error reading text: {e}"
            }

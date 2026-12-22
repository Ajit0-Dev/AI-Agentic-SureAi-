
import logging
import os
import asyncio
from typing import Dict, Any, Optional, List, Callable
from pathlib import Path
import sys

# Ensure root is in system path for imports
current_dir = os.path.dirname(os.path.abspath(__file__))
root_dir = os.path.dirname(os.path.dirname(current_dir))
if root_dir not in sys.path:
    sys.path.append(root_dir)

# Import AIConfigService directly
try:
    from surequoder.app.services.aiconfig_service import AIConfigService, ChatRequest
except ImportError as e:
    logging.getLogger(__name__).error(f"Failed to import AIConfigService: {e}")
    raise ImportError(f"SureQuoder Dependency Missing: {e}")

logger = logging.getLogger(__name__)

class GeminiCLIError(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(f"{code}: {message}")
        self.code = code
        self.message = message

class SureQuoderAdapter:
    """
    Adapter to use AIConfigService's chat_with_ai (Direct Mode) effectively replacing the brain.
    API keys are managed internally by SureQuoder via the llm_configs database.
    """

    def __init__(self, model_name: str = "gemini-2.5-flash"):
        self.log_callback = None
        self.model_name = model_name
        self._llm_config_id: Optional[int] = None  # User-selected provider/model config ID
        
        # Initialize the AIConfigService
        self.ai_service = AIConfigService()
        self.conversation_history = []
        
        self._log("INFO", "🔌 Initialized SureQuoderAdapter (Direct Mode via AIConfigService)")

    def set_log_callback(self, callback: Callable[[str, str], None]):
        """Set callback for CLI-like logging"""
        self.log_callback = callback

    def _log(self, level: str, message: str):
        """Internal logging helper"""
        if self.log_callback:
            self.log_callback(level, message)
        else:
            logger.log(logging.getLevelName(level), message)

    def switch_provider_config(self, llm_config_id: Optional[int]):
        """
        Switch the adapter to use a specific LLM config (provider+model) for all subsequent calls.
        If llm_config_id is None, it resets to "System Default (Auto-Rotate)" mode.
        """
        try:
            if llm_config_id is None:
                self._llm_config_id = None
                self._log("INFO", "🔄 Reset provider to System Default (Auto-Rotate)")
                # Update AIConfigService to clear the lock
                self.ai_service.set_llm_config_id(None)
                return

            from surequoder.llm_manager import LLMManager
            config = LLMManager.get_config(llm_config_id)
            if not config:
                raise ValueError(f"LLM config ID {llm_config_id} not found in database")
            
            self._llm_config_id = llm_config_id
            self.model_name = config.get('model_name', self.model_name)
            provider = config.get('provider_name', 'unknown')
            self._log("INFO", f"✅ Switched to provider: {provider} | model: {self.model_name} (config_id={llm_config_id})")
            
            # Also update MultiAgentSystem in AIConfigService so _rate_limited_api_call uses the right client
            self.ai_service.set_llm_config_id(llm_config_id)
        except Exception as e:
            self._log("ERROR", f"❌ switch_provider_config failed: {e}")
            raise

    def switch_model(self, model_name: str):
        """Switch model name (legacy compat used by MasterWorkflow per-agent model override)"""
        self.model_name = model_name
        self._log("INFO", f"🎯 Model switched to: {model_name}")

    async def send_message(self, message: str, context: Dict[str, Any] = None, agent_name: str = None, temperature: Optional[float] = None, mode: str = "direct") -> str:
        """
        Send message using AIConfigService.chat_with_ai in 'direct' or 'agent' mode.
        """
        try:
            self._log("INFO", f"🧠 SureQuoder Brain: Processing request for {agent_name or 'System'} (Mode: {mode})")
            
            # Prepare Context String if available
            context_str = ""
            if context:
                context_str = "\n".join([f"{k}: {v}" for k, v in context.items()])

            # Construct ChatRequest
            request = ChatRequest(
                message=message,
                mode=mode,  # Use passed mode
                context=context_str,
                chat_id="adapter-session-v1" # Reusing a session ID for continuity in this adapter instance
            )
            
            self._log("INFO", "📤 Sending payload to AIConfigService (Direct Mode)...")
            
            # Call AIConfigService
            result = await self.ai_service.chat_with_ai(request)
            
            if result.get("success"):
                # FAIL-FAST: Check for nested status failure
                if result.get("status") == "failed":
                     error = result.get("error") or "Unknown error"
                     # If the response text contains error details, include them
                     if "response" in result:
                         error += f" | Response: {result['response'][:200]}"
                     self._log("ERROR", f"❌ AIConfigService reported status failure: {error}")
                     raise Exception(f"AIConfigService Status Failed: {error}")

                content = result.get("response", "")
                
                # Log execution details if available
                if "run_instructions" in result:
                     self._log("DEBUG", f"📜 Run Instructions: {result['run_instructions'][:100]}...")
                
                if "agent_logs" in result:
                    for agent_log in result["agent_logs"]:
                        self._log("INFO", agent_log)
                
                self._log("INFO", "✅ Received response from AI (Direct Mode)")
                
                # Update local history
                self.conversation_history.append({"role": "user", "content": message})
                self.conversation_history.append({"role": "model", "content": content})
                
                return content
            else:
                error = result.get("error", "Unknown error")
                self._log("ERROR", f"❌ AIConfigService Failed: {error}")
                raise Exception(f"AIConfigService Failed: {error}")

        except Exception as e:
            self._log("ERROR", f"❌ Adapter Exception: {e}")
            raise e

    def get_model_info(self) -> Dict[str, Any]:
        """
        Returns information about available models and current configuration.
        Compatibility method.
        """
        return {
            "available_models": [self.model_name],
            "model_name": self.model_name,  # Required by bmad_api.py
            "current_model": self.model_name,
            "api_key_configured": True, # Managed internally by surequoder
            "adapter": "SureQuoder-Direct"
        }

    def get_api_key_status(self) -> Dict[str, Any]:
        """
        Returns status of API keys. Compatibility method.
        """
        # Since SureQuoder handles keys internally/via DB, we return a dummy valid status
        return {
             "gemini": {"configured": True, "valid": True, "message": "Managed by SureQuoder"},
             "anthropic": {"configured": False, "valid": False}, # Not used here
             "openai": {"configured": False, "valid": False}
        }

    
    def generate_single_response(self, prompt: str, context: Optional[str] = None, working_dir: Optional[str] = None, agent_name: str = None, temperature: Optional[float] = None) -> str:
        """
        Synchronous wrapper for send_message to be used by SequentialDocumentBuilder.
        EXECUTED IN A SEPARATE THREAD to ensure clean asyncio loop context for providers like OpenAI/Groq used by AnyIO.
        """
        # Prepare context dictionary if strings provided
        ctx_dict = {}
        if context:
            ctx_dict['prev_context'] = context
        if working_dir:
            ctx_dict['working_dir'] = working_dir
            
        async def _run():
            return await self.send_message(prompt, context=ctx_dict, agent_name=agent_name, temperature=temperature)

        # Run in a separate thread with its own event loop
        # This isolates the execution from any existing loop in the main thread (like Flask/MasterWorkflow)
        # and prevents 'unknown async library' errors from AnyIO/OpenAI
        import concurrent.futures
        with concurrent.futures.ThreadPoolExecutor(max_workers=1) as executor:
            future = executor.submit(asyncio.run, _run())
            return future.result()

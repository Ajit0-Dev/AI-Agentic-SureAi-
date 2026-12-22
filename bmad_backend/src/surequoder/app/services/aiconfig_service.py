from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from pathlib import Path
import os
import logging
from fastapi import HTTPException

# SureQuoder Imports
from surequoder.ai_agents import AIAgentManager
from surequoder.multi_agent_system import MultiAgentSystem
from surequoder.config import GEMINI_API_KEY, WORKSPACE_DIR
from surequoder.app.services.chat_service import ChatService

logger = logging.getLogger(__name__)

# --- Models ---
class ChatRequest(BaseModel):
    message: str
    mode: str = "ask"  # "ask", "agent", "direct"
    file_paths: Optional[List[str]] = None
    context: Optional[str] = ""
    chat_id: Optional[str] = None
    project_path: Optional[str] = None

# --- Service Class ---
class AIConfigService:
    def __init__(self):
        # Initialize Services
        self.ai_manager = AIAgentManager(GEMINI_API_KEY, WORKSPACE_DIR)
        self.multi_agent_system = MultiAgentSystem()
        self.chat_service = ChatService()
        self._llm_config_id: Optional[int] = None  # User-selected provider/model config

    def set_llm_config_id(self, config_id: Optional[int]):
        """Set the LLM config ID to use for all subsequent AI calls (provider/model override)"""
        self._llm_config_id = config_id
        self.multi_agent_system.set_llm_config_id(config_id)
        self.ai_manager.set_llm_config_id(config_id)

    async def chat_with_ai(self, request: ChatRequest) -> Dict[str, Any]:
        """Main entry point for Chat with AI - handles session management and mode delegation"""
        try:
            logger.info("AIConfigService: Processing chat request mode=%s, msg_len=%d", 
                        request.mode, len(request.message or ""))
            
            # 1. Manage Chat Session through ChatService
            chat_id = request.chat_id
            if not chat_id:
                chat_id = self.chat_service.create_chat()
                
            # 2. Handle Project Context Injection if path provided (First run setup)
            if request.project_path:
                 await self._handle_project_context(chat_id, request.project_path)
                
            # 3. Save User Message
            self.chat_service.save_message(chat_id, "user", request.message)
            self.chat_service.save_context_message(chat_id, "user", request.message)
            
            # 4. Fetch Context
            conversation_history = self.chat_service.get_context_string(chat_id)
            chat_metadata = self.chat_service.get_metadata(chat_id)
            current_project = chat_metadata.get("project_folder")
            
            result_response = {}
            
            # 5. Route to appropriate mode handler
            if request.mode == "direct":
                result_response = await self.execute_direct_mode(request, chat_id, conversation_history, current_project)
                
            elif request.mode == "agent":
                result_response = await self.execute_agent_mode(request, chat_id, conversation_history)
                
            else: # Default "ask" mode
                result_response = await self.execute_ask_mode(request, chat_id)
    
            # Always return chat_id
            result_response["chat_id"] = chat_id
            return result_response

        except Exception as e:
            logger.exception("AIConfigService Error: %s", e)
            raise e # Caller (Endpoint) should handle HTTP mapping

    async def _handle_project_context(self, chat_id: str, project_path_str: str):
        """Helper to scan project and inject context"""
        try:
             root_path = Path(project_path_str)
             if root_path.exists():
                 logger.info(f"Scanning project path: {root_path}")
                 tree = self._scan_project_structure(root_path)
                 
                 # Summarize (using AI)
                 summary = await self._generate_project_summary(project_path_str, tree)
                 
                 # Prepare Context Message
                 context_msg = f"SYSTEM: ROOT PATH set to {project_path_str}\n\nNAVIGATIONAL PRE-CONTEXT:\n{summary}\n\nFILE TREE:\n{tree}"
                 
                 # Save to Shadow Context
                 self.chat_service.save_context_message(chat_id, "developer", context_msg)
                 # Update metadata
                 self.chat_service.update_metadata(chat_id, {"project_folder": root_path.name})
                 logger.info(f"Injected project context for {root_path.name}")
        except Exception as e:
            logger.error(f"Failed to handle project context: {e}")

    async def execute_direct_mode(self, request: ChatRequest, chat_id: str, conversation_history: str, project_context: str) -> Dict[str, Any]:
        """Direct Execution Mode Handler"""
        try:
            # Execute via MultiAgentSystem
            result = await self.multi_agent_system.execute_direct_instruction(
                request.message, conversation_history, project_context
            )
            
            # Extract info
            created_files = result.get("project_context", {}).get("created_files", [])
            
            # Build Response Text
            response_text = f"🤖 **AI Direct Execution**\n\n"
            if result.get("success"):
                response_text += "✅ **Direct Operations completed!**\n\n"
                if created_files:
                    response_text += "📁 **Created/Modified Files:**\n"
                    for f in created_files:
                        response_text += f"• `{f.get('path', 'Unknown')}` - {f.get('type', 'Unknown')}\n"
                    response_text += "\n"
                else:
                    response_text += "No files were created or modified.\n\n"
                
                if result.get("run_instructions"):
                    response_text += f"\n```\n{result['run_instructions']}\n```\n\n"
            else:
                 response_text += f"❌ **Action failed**\nError: {result.get('error', 'Unknown')}\n"
            
            # Save to Main Chat
            self.chat_service.save_message(chat_id, "model", response_text, metadata={"mode": "direct"})
            # Save Summary to Shadow Context
            summary = self._generate_response_summary(result)
            self.chat_service.save_context_message(chat_id, "model", summary)
            
            # Update Project Metadata if changed
            if "project_context" in result:
                new_project = result["project_context"].get("project_name")
                if new_project and new_project != project_context:
                    self.chat_service.update_metadata(chat_id, {"project_folder": new_project})
            
            return {
                "success": True,
                "mode": "direct",
                "response": response_text,
                "status": "success" if result.get("success") else "failed",
                "run_instructions": result.get("run_instructions", ""),
                "project_context": result.get("project_context", {}),
                "agent": "Analysis & Execution",
                "created_files": created_files,
                "trigger_file_refresh": True
            }
        except Exception as e:
            logger.exception("Direct Mode Error: %s", e)
            return {"success": False, "error": str(e), "mode": "direct"}

    async def execute_agent_mode(self, request: ChatRequest, chat_id: str, conversation_history: str) -> Dict[str, Any]:
        """Agent Mode Handler"""
        try:
            full_prompt = request.message
            
            # Logic for IO8 Bootstrap
            # if "io8" in request.message.lower() and "project" in request.message.lower() and "create" in request.message.lower():
            #      # Dynamic import to avoid cycles or load only when needed
            #      from surequoder.app.services.agent_workflow_service import AgentWorkflowService
            #      logger.info("⚡ Triggering IO8 Bootstrap Workflow")
            #      full_prompt = AgentWorkflowService.generate_io8_bootstrap_prompt()
            if conversation_history:
                 full_prompt = f"CONTEXT:\n{conversation_history}\n\nTASK: {request.message}"
            
            result = await self.multi_agent_system.execute_agent_instruction(full_prompt)
            
            response_text = f"🤖 **AI Agent Execution**\n\n"
            if result.get("success"):
                 response_text += f"{result.get('response')}\n\n"
                 logs = result.get("agent_logs", [])
                 if logs:
                     response_text += "**Execution Steps:**\n" + "\n".join([f"• `{step}`" for step in logs])
            else:
                 response_text += f"❌ **Agent Failed**: {result.get('error')}"
            
            # Save Persistence
            self.chat_service.save_message(chat_id, "model", response_text, metadata={"mode": "agent"})
            
            # Shadow Summary
            logs = result.get("agent_logs", [])
            summary = f"ACTION: Agent Execution | Goal: {request.message[:50]}..."
            if logs:
                summary += "\nTOOLS USED:\n" + "\n".join([l[:100] for l in logs])
            self.chat_service.save_context_message(chat_id, "model", summary)

            return {
                 "success": True,
                 "mode": "agent",
                 "response": response_text,
                 "status": "success" if result.get("success") else "failed",
                 "agent_logs": result.get("agent_logs", []),
                 "agent": "Tool Use Agent"
            }
        except Exception as e:
             logger.exception("Agent Mode Error: %s", e)
             return {"success": False, "error": str(e), "mode": "agent"}

    async def execute_ask_mode(self, request: ChatRequest, chat_id: str) -> Dict[str, Any]:
        """Ask Mode Handler"""
        try:
            response = await self.ai_manager.process_code_request(
                request.message, "developer", request.file_paths
            )
            
            # Save Persistence
            resp_content = response.get("response", "No response")
            if isinstance(resp_content, dict): resp_content = str(resp_content)
            
            self.chat_service.save_message(chat_id, "model", resp_content, metadata={"mode": "ask"})
            # No shadow context for simple ask? Original code didn't have it explicitly besides "model" response. 
            # We should probably save it for consistency so context carries over.
            self.chat_service.save_context_message(chat_id, "model", resp_content)
            
            return response
        except Exception as e:
            logger.exception("Ask Mode Error: %s", e)
            return {
                "success": False, 
                "error": str(e), 
                "mode": "ask",
                "setup_required": "First set provider" in str(e)
            }

    # --- Helper Methods ---
    
    def _scan_project_structure(self, root_path: Path, prefix: str = "", max_depth: int = 3, current_depth: int = 0) -> str:
        """Visual tree scanner"""
        structure = ""
        try:
            if not root_path.exists(): return "Path does not exist."
            if current_depth > max_depth: return ""
            
            items = sorted(os.listdir(root_path))
            exclude_dirs = {".git", "__pycache__", "node_modules", "venv", ".vscode", "dist", "build", ".idea"}
            exclude_files = {".DS_Store", ".env", "package-lock.json", "yarn.lock"}
            
            items = [i for i in items if i not in exclude_files and i not in exclude_dirs]
            if len(items) > 20 and current_depth > 0:
                 items = items[:20] + ["... (more files)"]
            
            count = len(items)
            for index, item in enumerate(items):
                is_last = index == count - 1
                connector = "└── " if is_last else "├── "
                path = root_path / item
                structure += f"{prefix}{connector}{item}\n"
                
                if path.is_dir() and item != "... (more files)":
                    extension = "    " if is_last else "│   "
                    structure += self._scan_project_structure(path, prefix + extension, max_depth, current_depth + 1)
        except Exception as e:
            structure += f"{prefix}Error scanning: {e}\n"
        return structure

    async def _generate_project_summary(self, project_path: str, tree_structure: str) -> str:
        """Generate project summary using AI"""
        readme_content = ""
        try:
            readme = Path(project_path) / "README.md"
            if readme.exists():
                content = readme.read_text(encoding='utf-8')
                readme_content = f"EXISTING README:\n{content[:3000]}\n"
        except: pass

        safe_tree = tree_structure[:4000] + ("\n... (Truncated)" if len(tree_structure) > 4000 else "")
        prompt = f"""
        You are an Expert Software Architect. Analyze this project structure.
        PROJECT PATH: {project_path}
        {readme_content}
        FILE TREE (Truncated):
        {safe_tree}
        TASK: Connect tech stack, entry points, architecture, and concise summary.
        """
        try:
             response = await self.ai_manager.process_code_request(prompt, "architect", [])
             return str(response.get("response", "Could not generate summary."))
        except Exception as e:
            return f"Summary Failed: {e}"

    def _generate_response_summary(self, result: Dict[str, Any]) -> str:
        """Generate concise summary for LLM context"""
        if not result.get("success"):
            return f"ACTION FAILED: {result.get('error', 'Unknown')}"
            
        summary = "ACTION: Direct Execution | STATUS: Success"
        created = result.get("project_context", {}).get("created_files", [])
        if created:
            summary += "\nFILES MODIFIED:\n" + "\n".join([f"{f.get('path')}: {f.get('context_summary', 'Modified')}" for f in created])
        else:
            summary += "\nFILES MODIFIED: None"
        return summary

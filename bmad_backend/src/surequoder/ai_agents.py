import os
import json
import asyncio
from pathlib import Path
from typing import List, Dict, Optional, Tuple
from dataclasses import dataclass
from concurrent.futures import ThreadPoolExecutor
import logging
from surequoder.llm_manager import LLMManager
from surequoder.config import MAX_CHUNK_SIZE, MAX_FILE_SIZE_FOR_CONTEXT

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@dataclass
class AIAgent:
    name: str
    role: str
    description: str
    system_prompt: str
    model: str = "gemini-2.5-flash"
    max_tokens: int = 4000
    temperature: float = 0.7

class CodeChunker:
    """Handles chunking large code files to avoid token limits"""
    
    def chunk_file(self, content: str, file_path: str) -> List[Dict[str, str]]:
        """Split large files into manageable chunks"""
        if len(content) <= MAX_FILE_SIZE_FOR_CONTEXT:
            return [{"content": content, "path": file_path}]
        
        chunks = []
        lines = content.split('\n')
        current_chunk = []
        current_size = 0
        
        for line in lines:
            line_size = len(line) + 1  # +1 for newline
            if current_size + line_size > MAX_CHUNK_SIZE and current_chunk:
                chunks.append({
                    "content": '\n'.join(current_chunk),
                    "path": f"{file_path} (chunk {len(chunks) + 1})"
                })
                current_chunk = [line]
                current_size = line_size
            else:
                current_chunk.append(line)
                current_size += line_size
        
        if current_chunk:
            chunks.append({
                "content": '\n'.join(current_chunk),
                "path": f"{file_path} (chunk {len(chunks) + 1})"
            })
        
        return chunks

class AIAgentManager:
    """Manages multiple AI agents with different roles"""
    
    def __init__(self, api_key: str = None, workspace_dir: Path = None):
        self.workspace_dir = workspace_dir
        self.chunker = CodeChunker()
        self.executor = ThreadPoolExecutor(max_workers=4)
        self._llm_config_id: Optional[int] = None
        # Lazy load provider to prevent startup crash
        
        # Initialize AI agents with different roles
        self.agents = {
            "developer": AIAgent(
                name="Code Developer",
                role="developer",
                description="Expert at writing, debugging, and optimizing code",
                system_prompt="""You are an Expert Senior Software Developer. Your role is to:
                - Write PRODUCTION-GRADE, clean, efficient, and well-documented code
                - PROVIDE COMPLETE IMPLEMENTATIONS (No placeholders like "// code here")
                - Debug and fix issues with robust solutions
                - Optimize code performance and readability
                - Follow modern best practices and coding standards
                - Provide clear explanations for your code changes
                
                CRITICAL RULES:
                1. Always respond with practical, actionable code solutions.
                2. Do not leave TO-DOs or comments instead of code. Write the full logic.
                3. Use industry-standard libraries and patterns.""",
                model="default",
                max_tokens=4000,
                temperature=0.7
            ),
        }
    
    def set_llm_config_id(self, config_id: Optional[int]):
        """Set a specific LLM configuration ID to override the system default"""
        self._llm_config_id = config_id

    async def call_ai_model(self, agent: AIAgent, prompt: str, context: str = "") -> str:
        """Make API call with multi-level rotation support (Key -> Provider)"""
        last_error = "Unknown error"
        provider_attempts = 0
        MAX_PROVIDER_ROTATIONS = 5
        
        while provider_attempts < MAX_PROVIDER_ROTATIONS:
            provider_attempts += 1
            try:
                # Dynamically get client to support switching
                if self._llm_config_id:
                    llm_provider = LLMManager.get_client_by_config_id(self._llm_config_id)
                else:
                    llm_provider = LLMManager.get_llm_client()
                
                current_key = getattr(llm_provider, 'api_key', None)
                
                # Loop for keys of the SAME provider (up to 3 keys)
                key_rotation_attempts = 0
                while key_rotation_attempts < 3:
                    key_rotation_attempts += 1
                    
                    # Inner loop for retries on the SAME key
                    for call_attempt in range(2):
                        try:
                            result = await llm_provider.generate_code(prompt, agent.max_tokens, agent.temperature)
                            
                            if result.get("success"):
                                return result.get("content", "No content generated")
                            else:
                                error_msg = result.get("error", "Unknown").lower()
                                logger.error(f"Ask Mode attempt {call_attempt + 1} failed: {error_msg}")
                                last_error = error_msg
                                if call_attempt == 0:
                                    await asyncio.sleep(2)
                                    continue
                        except Exception as e:
                            logger.error(f"Ask Mode attempt {call_attempt + 1} exception: {e}")
                            last_error = str(e)
                            if call_attempt == 0:
                                await asyncio.sleep(2)
                                continue
                    
                    # Key failed twice -> Try to rotate key for the SAME provider
                    logger.warning(f"⚠️ Ask Mode failed twice for key ...{current_key[-4:] if current_key else 'None'}. Rotating key...")
                    if LLMManager.rotate_key(current_key):
                        # Re-instantiate client with new default key for same provider
                        llm_provider = LLMManager.get_llm_client()
                        current_key = getattr(llm_provider, 'api_key', None)
                        continue # Retry key loop
                    else:
                        # Key rotation failed -> This provider is exhausted.
                        if self._llm_config_id:
                            # If user locked a config and it's exhausted, we must rotate to stay alive.
                            # We unset the lock so it picks up the next available provider from LLMManager.
                            logger.warning(f"⚠️ Pinned provider (ID: {self._llm_config_id}) exhausted. Unsetting pin to allow fallback...")
                            self._llm_config_id = None
                        
                        logger.warning(f"❌ Provider exhausted. Rotating to next available provider...")
                        if LLMManager.rotate_provider():
                            break # Break key loop to retry outer provider loop (re-gets client)
                        else:
                            return f"All Providers Exhausted. Last Error: {last_error}"

            except Exception as e:
                logger.error(f"Fatal error in Ask Mode call: {e}")
                if "First set provider" in str(e):
                    raise e
                last_error = str(e)
                break
        
        return f"Error after maximum rotation attempts: {last_error}"
    
    def get_project_context(self, file_paths: Optional[List[str]] = None) -> str:
        """Get project context from files"""
        if not file_paths:
            return "No specific files provided for context"
        
        context_parts = []
        for file_path in file_paths:
            try:
                full_path = self.workspace_dir / file_path
                if full_path.exists() and full_path.is_file():
                    content = full_path.read_text(encoding='utf-8')
                    if len(content) > MAX_FILE_SIZE_FOR_CONTEXT:
                        chunks = self.chunker.chunk_file(content, file_path)
                        for chunk in chunks:
                            context_parts.append(f"File: {chunk['path']}\n```\n{chunk['content']}\n```\n")
                    else:
                        context_parts.append(f"File: {file_path}\n```\n{content}\n```\n")
                else:
                    context_parts.append(f"File: {file_path} (not found)")
            except Exception as e:
                logger.error(f"Error reading file {file_path}: {e}")
                context_parts.append(f"File: {file_path} (error reading: {e})")
        
        return "\n".join(context_parts)
    
    async def process_code_request(self, prompt: str, agent_role: str = "developer", 
                                 file_paths: Optional[List[str]] = None) -> Dict:
        """Process a code request using the specified AI agent"""
        try:
            agent = self.agents.get(agent_role)
            if not agent:
                return {
                    "success": False,
                    "error": f"Unknown agent role: {agent_role}",
                    "agent": "unknown"
                }
            
            # Get project context
            context = self.get_project_context(file_paths)
            
            # Call AI model
            response = await self.call_ai_model(agent, prompt, context)
            
            return {
                "success": True,
                "response": response,
                "agent": agent.name,
                "context_used": bool(file_paths),
                "files_referenced": file_paths or []
            }
            
        except Exception as e:
            logger.error(f"Error processing code request: {e}")
            if "First set provider" in str(e):
                raise e
            return {
                "success": False,
                "error": str(e),
                "agent": "unknown"
            }
    
    def get_available_agents(self) -> List[Dict]:
        """Get list of available AI agents"""
        return [
            {
                "id": role,
                "name": agent.name,
                "description": agent.description,
                "model": agent.model
            }
            for role, agent in self.agents.items()
        ]

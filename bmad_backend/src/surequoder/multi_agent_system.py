import json
import asyncio
from typing import Dict, List, Any, Optional
from dataclasses import dataclass
import logging
import time
import os
from surequoder.llm_manager import LLMManager
from pathlib import Path
from surequoder.tools.tool_registry import registry

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@dataclass
class ProjectFile:
    path: str
    content: str
    file_type: str
    dependencies: List[str] = None
    
    def __post_init__(self):
        if self.dependencies is None:
            self.dependencies = []


class MultiAgentSystem:
    def __init__(self, gemini_api_key: str = None):
        # We don't initialize LLM provider here to allow server startup without config
        self.workspace_dir = Path(__file__).resolve().parent / "workspace"
        self.last_api_call = 0
        self.min_delay_between_calls = 6
        self.conversation_history: List[AgentMessage] = []
        self.max_iterations = 10
        self.current_step = 0 # Added for new start_project logic
        self._llm_config_id: Optional[int] = None  # User-selected provider/model config ID

    def set_llm_config_id(self, config_id: Optional[int]):
        """Set the LLM config ID to use for all subsequent API calls"""
        self._llm_config_id = config_id
        logger.info(f"MultiAgentSystem: LLM config_id set to {config_id}")
        
    def _log_token_usage(self, response: Dict[str, Any], context_desc: str = "API Call"):
        """Log token usage from response"""
        if "usage" in response:
            usage = response["usage"]
            in_tokens = usage.get("input_tokens", 0)
            out_tokens = usage.get("output_tokens", 0)
            total = usage.get("total_tokens", 0)
            logger.info(f"\n\n💰 {context_desc} Token Usage: In={in_tokens:,} | Out={out_tokens:,} | Total={total:,} \n\n")
            # Could accumulate stats here if self.total_usage was tracked
            
    def _is_permanent_error(self, error_msg: str) -> bool:
        """Returns True for errors that should NOT be retried (permanent failures)"""
        error_lower = (error_msg or '').lower()
        permanent_signals = [
            '401', 'unauthorized', 'invalid api key', 'api_key_invalid',
            'quota exceeded', 'quota exhausted', 'billing not enabled',
            'insufficient_quota', 'resource_exhausted',
            '400', 'bad request'
        ]
        return any(sig in error_lower for sig in permanent_signals)

    def _is_rate_limit_error(self, error_msg: str) -> bool:
        """Returns True for transient rate-limit errors (should wait, not retry immediately)"""
        error_lower = (error_msg or '').lower()
        return '429' in error_lower or 'too many requests' in error_lower

    async def _rate_limited_api_call(self, prompt: str, max_tokens: int = None, output_json: bool = False, tools: Optional[List[Dict[str, Any]]] = None) -> Dict[str, Any]:
        """Make rate-limited API calls with automatic key rotation AND provider rotation support"""

        provider_attempts = 0
        MAX_PROVIDER_ROTATIONS = 10  # Safety break
        tried_providers = set()  # Guard against infinite provider loops

        while provider_attempts < MAX_PROVIDER_ROTATIONS:
            provider_attempts += 1

            # 1. Get Current Client
            if self._llm_config_id:
                client = LLMManager.get_client_by_config_id(self._llm_config_id)
            else:
                client = LLMManager.get_llm_client()

            current_key = getattr(client, 'api_key', None)
            current_config = LLMManager.get_default_config()
            current_config_id = current_config['id'] if current_config else None

            # Guard: have we already tried this provider config? Break infinite loops.
            if current_config_id and current_config_id in tried_providers:
                logger.error("❌ All distinct providers have been tried. Stopping rotation.")
                break
            if current_config_id:
                tried_providers.add(current_config_id)

            # 2. Try with this key — classify errors to decide retry vs. immediate rotate
            error_msg = None

            for call_attempt in range(2):  # At most 2 attempts per key (only for transient errors)
                current_time = time.time()
                time_since_last_call = current_time - self.last_api_call

                if time_since_last_call < self.min_delay_between_calls:
                    sleep_time = self.min_delay_between_calls - time_since_last_call
                    await asyncio.sleep(sleep_time)

                try:
                    if tools:
                        # Use generate_content for tool calls
                        response = await client.generate_content(prompt, tools=tools, max_tokens=max_tokens or 4000)
                    elif hasattr(client, 'generate_code'):
                        if output_json:
                            response = await client.generate_code(prompt, max_tokens=max_tokens or 4000, output_json=True)
                        else:
                            response = await client.generate_code(prompt, max_tokens=max_tokens or 4000)
                    else:
                        response = await client.chat(prompt, max_tokens=max_tokens or 4000)

                    if response.get("success"):
                        self.last_api_call = time.time()
                        self._log_token_usage(response, context_desc="LLM Request")
                        return response
                    else:
                        error_msg = response.get("error", "Unknown Error")
                        logger.error(f"API Attempt {call_attempt + 1} failed: {error_msg}")

                        if self._is_permanent_error(error_msg):
                            break  # No retry — go straight to key/provider rotation
                        if self._is_rate_limit_error(error_msg):
                            logger.warning("⚠️ Rate limit hit — waiting 30s before rotating")
                            await asyncio.sleep(30)
                            break
                        if call_attempt == 0:
                            await asyncio.sleep(2)
                            continue

                except Exception as e:
                    error_msg = str(e)
                    logger.error(f"API Attempt {call_attempt + 1} exception: {error_msg}")
                    if self._is_permanent_error(error_msg):
                        break
                    if self._is_rate_limit_error(error_msg):
                        logger.warning("⚠️ Rate limit hit — waiting 30s before rotating")
                        await asyncio.sleep(30)
                        break
                    if call_attempt == 0:
                        await asyncio.sleep(2)
                        continue

            # 3. Current key failed — try to rotate KEY within same provider
            logger.warning(f"⚠️ Key ...{current_key[-4:] if current_key else 'None'} failed. Attempting Key Rotation...")

            if LLMManager.rotate_key(current_key):
                logger.info("✅ Key rotated successfully. Retrying with new key...")
                tried_providers.discard(current_config_id)  # Allow retry with new key on same provider
                continue

            # 4. No keys left for this provider — try provider rotation
            logger.warning("⚠️ No more keys for this provider. Attempting Provider Rotation...")

            # If user pinned a specific provider and it's exhausted — stop, don't silently override
            if self._llm_config_id:
                logger.error(f"❌ Pinned provider (config_id={self._llm_config_id}) has no available keys.")
                return {
                    "success": False,
                    "error": "Your selected provider has no available API keys. Please select a different provider or reset exhausted keys.",
                    "pin_exhausted": True
                }

            if LLMManager.rotate_provider():
                logger.info("✅ Provider rotated successfully. Retrying with new provider...")
                continue
            else:
                logger.error("❌ All providers exhausted.")
                break

        return {"success": False, "error": "All API keys and available providers are exhausted."}
    

    

    
    def _extract_json(self, content: str) -> Dict[str, Any]:
        """
        Robust 4-tier JSON extraction:
        1. Direct json.loads
        2. Clean markdown fences
        3. Regex outer braces
        4. _repair_json (last resort for truncated)
        """
        if not content:
            return {}

        # 1. Try direct
        try:
            return json.loads(content)
        except json.JSONDecodeError:
            pass

        # 2. Try cleaning markdown
        cleaned = content.strip()
        if "```" in cleaned:
            # Remove fences - look for first { and last }
            start = cleaned.find("{")
            end = cleaned.rfind("}")
            if start != -1 and end != -1:
                json_candidate = cleaned[start:end+1]
                try:
                    return json.loads(json_candidate)
                except json.JSONDecodeError:
                    pass

        # 3. Regex approach (Manual)
        import re
        try:
            # Find the largest {...} block
            matches = re.findall(r'\{.*\}', content, re.DOTALL)
            if matches:
                # Sort by length, try longest first
                for match in sorted(matches, key=len, reverse=True):
                    try:
                        return json.loads(match)
                    except json.JSONDecodeError:
                        continue
        except Exception:
            pass

        # 4. Fallback to repair
        return self._repair_json(content)

    def _repair_json(self, json_str: str) -> Dict[str, Any]:
        """
        Attempt to repair truncated JSON response.
        Handles cases where LLM output is cut off due to token limits.
        Strategy: Find the last valid file object closure and close the array/root object.
        """
        if not json_str:
            return {}

        # Basic cleanup
        json_str = json_str.strip()

        # If it doesn't even start with {, give up
        if not json_str.startswith("{"):
            return {}

        # If it's already valid, just return it
        try:
            return json.loads(json_str)
        except json.JSONDecodeError:
            pass

        # Heuristic: try to find the last complete "operation" item in the files array
        try:
            # If it's just missing closing braces at the very end
            temp_str = json_str
            for _ in range(3): # Try adding up to 3 closing tokens
                try:
                    return json.loads(temp_str)
                except json.JSONDecodeError:
                    if temp_str.rstrip().endswith("]"):
                        temp_str += "}"
                    elif temp_str.rstrip().endswith("}"):
                        temp_str += "]}"
                    else:
                        temp_str += "}"

            # Advanced: find last object closure within array
            last_obj_end = json_str.rfind('},')
            if last_obj_end != -1:
                valid_part = json_str[:last_obj_end+1]
                repaired = valid_part + "]}"
                try: return json.loads(repaired)
                except: pass
                
                # Try just closing the root object if no array
                repaired = valid_part + "}"
                try: return json.loads(repaired)
                except: pass

        except Exception as e:
            logger.error(f"Heuristic JSON repair failed: {e}")

        return {}
    
    def _get_file_type(self, path: str) -> str:
        """Determine file type from path"""
        if path.endswith('.py'):
            return "python"
        elif path.endswith('.html'):
            return "html"
        elif path.endswith('.css'):
            return "css"
        elif path.endswith('.js'):
            return "javascript"
        elif path.endswith('.json'):
            return "json"
        elif path.endswith('.md'):
            return "markdown"
        elif path.endswith('.txt'):
            return "text"
        else:
            return "text"
    
    async def _write_single_file(self, project_file: ProjectFile, project_folder: str = None) -> bool:
        """Write a single file to disk with proper folder structure and safety checks."""
        try:
            raw_path = project_file.path
            
            # Normalize separators
            file_path = raw_path.replace('\\', '/')
            if file_path.startswith('/'):
                file_path = file_path[1:]
            
            # Safety check: prevent directory traversal
            if '..' in file_path:
                logger.warning(f"⚠️ Security warning: detected '..' in path {file_path}. Sanitizing...")
                file_path = file_path.replace('..', '')
                
            # Prepend project folder if provided and not already included
            if project_folder:
                # Normalization for project folder check to avoid double handling
                clean_project_folder = project_folder.replace('\\', '/')
                if not file_path.startswith(f"{clean_project_folder}/"):
                    file_path = f"{clean_project_folder}/{file_path}"
            
            # Update the project file path object to reflect the real, sanitized path
            project_file.path = file_path
                
            # Create absolute path using safe joining
            # resolve() helps in catching any remaining traversal issues if checked against base
            full_path = (self.workspace_dir / file_path).resolve()
            
            # Strict containment check: Ensure full_path is inside workspace_dir
            if not str(full_path).startswith(str(self.workspace_dir.resolve())):
                logger.error(f"❌ Access Denied: Attempted to write outside workspace: {full_path}")
                return False
            
            # Ensure parent directory exists (handles deep nesting: frontend/src/components/...)
            full_path.parent.mkdir(parents=True, exist_ok=True)
            
            # Write file content
            full_path.write_text(project_file.content, encoding='utf-8')
            logger.info(f"✅ Saved file: {file_path}")
            return True
            
        except Exception as e:
            logger.error(f"❌ Failed to write file {project_file.path}: {e}")
            return False

    def _scan_workspace(self, max_files: int = 50) -> str:
        """Scan workspace to get context of existing files"""
        try:
            if not self.workspace_dir.exists():
                return "Workspace is empty."
                
            files_summary = []
            count = 0
            
            for path in self.workspace_dir.rglob('*'):
                if count >= max_files:
                    files_summary.append("... (more files truncated)")
                    break
                    
                if path.is_file() and not any(p.startswith('.') for p in path.parts):
                    # Ignore common ignore patterns
                    if any(x in str(path) for x in ['__pycache__', 'node_modules', '.git', 'venv']):
                        continue
                        
                    rel_path = path.relative_to(self.workspace_dir)
                    files_summary.append(f"- {rel_path}")
                    count += 1
            
            if not files_summary:
                return "Workspace is empty."
                
            return "Current Workspace Files:\n" + "\n".join(files_summary)
            
        except Exception as e:
            logger.error(f"Workspace scan failed: {e}")
            return "Error scanning workspace."

    def _truncate_history(self, history: str, max_chars: int = 20000) -> str:
        """Keep only the recent part of conversation history"""
        if len(history) <= max_chars:
            return history
        
        truncated = history[-max_chars:]
        # Try to cut at a newline to be clean
        first_newline = truncated.find('\n')
        if first_newline != -1:
            truncated = truncated[first_newline+1:]
        
        logger.info(f"✂️ Truncated history: {len(history)} -> {len(truncated)} chars")
        return "...(older history truncated)...\n" + truncated

    async def execute_direct_instruction(self, user_request: str, conversation_history: str = "", project_folder_context: str = None) -> Dict[str, Any]:
        """
        Execute a direct instruction with smart context awareness:
        1. Scan workspace for existing files
        2. Ask LLM which files are relevant to read (if any)
        3. Read those files to get full context
        4. Execute the update/create operation
        """
        logger.info(f"🚀 Executing direct instruction: {user_request} | Context Project: {project_folder_context}")
        
        # Optimize History
        if conversation_history:
             conversation_history = self._truncate_history(conversation_history)
        
        # --- Step 1: Scan Workspace ---
        files_summary = self._scan_workspace(max_files=50)
        file_context = ""
        read_files_list = []
        
        # Only perform read analysis if workspace is not empty
        if "Workspace is empty" not in files_summary:
            try:
                # --- Step 2: Identify relevant files to read ---
                # Include history in analysis to know what file we were just talking about
                analysis_prompt = f"""
                You are an Expert Developer. The user wants to: "{user_request}"
                
                PREVIOUS CONVERSATION HISTORY:
                {conversation_history}
                
                Current Project Files:
                {files_summary}
                
                Which of these files do you need to READ to fulfill this request? 
                Return a JSON object: {{ "files_to_read": ["path/to/file1", "path/to/file2"] }}
                If no files need to be read (fresh project), return {{ "files_to_read": [] }}
                """
                
                # Fast call for analysis
                analysis_resp = await self._rate_limited_api_call(analysis_prompt, max_tokens=1000, output_json=True)
                
                # FAIL-FAST: If analysis failed (e.g. Auth Error), return immediately
                if not analysis_resp.get("success", False):
                     return {"success": False, "error": f"Context analysis failed: {analysis_resp.get('error')}"}

                if isinstance(analysis_resp, dict) and "content" in analysis_resp:
                    try:
                        analysis_data = json.loads(analysis_resp["content"])
                        files_to_read = analysis_data.get("files_to_read", [])
                        
                        # --- Step 3: Read content ---
                        for file_path in files_to_read:
                            # Safety check: path must be in summary (re-verify existence)
                            full_path = (self.workspace_dir / file_path).resolve()
                            if full_path.exists() and full_path.is_file():
                                content = full_path.read_text(encoding='utf-8')
                                # Truncate if too huge
                                if len(content) > 30000:
                                    content = content[:30000] + "\n... (truncated)"
                                file_context += f"\n=== FILE: {file_path} ===\n{content}\n"
                                read_files_list.append(file_path)
                                
                    except Exception as e:
                        logger.warning(f"Failed to parse analysis response: {e}")
                        
            except Exception as e:
                logger.error(f"Context analysis step failed: {e}")
                return {"success": False, "error": f"Context analysis fatal error: {str(e)}"}
        
        # --- Step 4: Execute with Context ---
        
        # --- Step 4: Execute with Context ---
        
        # Determine strict project name instruction
        project_instruction = ""
        if project_folder_context:
            project_instruction = f"""
            CRITICAL: You MUST use the existing project name "{project_folder_context}".
            All files should be relative to this project folder. 
            Do NOT create a new project name.
            """
        
        # PROMPT BIFURCATION: Logic to choose between "Fresh Start" and "Update/Context" prompts
        is_update_context = (conversation_history and len(conversation_history) > 10) or file_context or project_folder_context
        
        if not is_update_context:
            # --- SCENARIO 1: FRESH START (New Chat, No Context) ---
            prompt = f"""
            You are an Expert Senior Full-Stack Developer. Your task is to Execute the following request with PRODUCTION-GRADE quality:

            
            REQUEST: "{user_request}"
            
            Generate a JSON OBJECT describing the files to create.
            
            STRUCTURE:
            {{
                "project_name": "NameOfProject", # PascalCase
                "files": [
                    {{
                        "operation": "write",
                        "path": "path/to/file.ext",
                        "content": "FULL CONTENT HERE",
                        "context_summary": "Concise technical summary of changes (e.g. 'Added Login class with auth methods') for future AI context."
                    }}
                ]
            }}
            
            CRITICAL RULES:
            1. **PRODUCTION QUALITY**: Write clean, modern, efficient, and fully functional code.
            2. **QUALITY**: Use modern frameworks/practices. Code must be visually stunning and robust.
            3. **COMPLETENESS**: Generate ALL necessary files (HTML, CSS, JS, Backend, README).
            4. **QUALITY**: Use modern frameworks/practices. Code must be visually stunning and robust.
            5. **NO PLACEHOLDERS**: Do not use comments like "// implementation here". Write the ACTUAL working code.
            6. **FULL STACK**: If requested, provide BOTH frontend and backend files.
            7. **PROJECT STRUCTURE**: Use industry-standard folder structures (e.g., separate src, public, components folders).
            8. **VALID JSON**: Return ONLY valid JSON.
            """
        else:
            # --- SCENARIO 2: UPDATE / CONTEXT AWARE (Existing Project) ---
            prompt = f"""
            You are an Expert Maintenance Developer. Your goal is to UPDATE or EXTEND an existing system.
            
            REQUEST: "{user_request}"
            
            PREVIOUS HISTORY:
            {conversation_history.strip() if conversation_history else "N/A"}
            
            FILE CTX:
            {file_context if file_context else "No files read."}
            
            {project_instruction}
            
            Generate a JSON OBJECT describing the file operations.
            
            STRUCTURE:
            {{
                "project_name": "{project_folder_context if project_folder_context else "ExistingProject"}",
                "files": [
                    {{
                        "operation": "write", # 'write' handles both create and update
                        "path": "path/to/file.ext",
                        "content": "FULL UPDATED CONTENT (No diffs)",
                        "context_summary": "Concise technical summary of changes (e.g. 'Updated styling for dark mode') for future AI context."
                    }}
                ]
            }}
            
            CRITICAL RULES:
            1. **ACTION BIAS**: If the user is repeating a request, assume the previous implementation was WRONG or INCOMPLETE. Re-write the code to fix it.
            2. **CONSISTENCY**: Respect existing code style and structure.
            3. **FULL UPDATES**: When modifying a file, return the WHOLE content, not just changed lines.
            4. **VALID JSON**: Return ONLY valid JSON.
            """
        
        try:
            # Request high token limit and NATIVE JSON MODE for robust parsing
            response = await self._rate_limited_api_call(prompt, max_tokens=8000, output_json=True)
            
            if isinstance(response, dict) and response.get("success") == False:
                 return {"success": False, "error": response.get("error")}
            
            # 2. Parse JSON
            data = {}
            if isinstance(response, dict) and "content" in response:
                content = response["content"]
                logger.info(f"📝 LLM JSON Response (Direct): {content[:100]}...") # Log summary
                
                data = self._extract_json(content)
                if not data:
                    return {"success": False, "error": "Failed to parse AI instructions. The response was not valid JSON or was too truncated.", "raw_response": content}
            
            # 3. Execute Operations
            results = []
            created_files = []
            
            project_base_name = data.get("project_name", "DirectExecution")
            
            # LOGIC UPDATE: Enforce project folder if provided
            if project_folder_context:
                project_name = project_folder_context
                logger.info(f"Using forced project persistence: {project_name}")
            else:
                # If no forced context, use timestamp logic ONLY if file_context is missing (fresh project)
                # But wait, if we read files, we might be in "Any" folder. 
                # Let's keep the timestamp logic for NEW (non-persistent) projects just to be safe.
                use_timestamp = True
                if file_context and read_files_list:
                     use_timestamp = False
                     
                if use_timestamp:
                    import time
                    project_name = f"{project_base_name}_{int(time.time())}"
                else:
                    project_name = project_base_name
            
            operations = data.get("files", [])
            if not isinstance(operations, list):
                operations = []
            
            for op in operations:
                op_type = op.get("operation", "write").lower()
                path = op.get("path")
                content = op.get("content", "")
                
                if not path: continue
                    
                if op_type in ["write", "update"]:
                    # Create ProjectFile object
                    project_file = ProjectFile(
                        path=path,
                        content=content,
                        file_type=self._get_file_type(path)
                    )
                    
                    # If forcing project folder, use it.
                    # Note: We must ensure 'path' is relative to that folder if it's meant to be inside.
                    # Or 'path' includes the folder already? 
                    # Usually 'path' is "src/index.html". With 'project_folder' arg, it becomes "MyProject/src/index.html".
                    
                    target_folder = project_name
                    
                    success = await self._write_single_file(project_file, project_folder=target_folder)
                    
                    results.append({
                        "path": f"{target_folder}/{path}" if target_folder else path,
                        "operation": op_type,
                        "status": "success" if success else "failed"
                    })
                    if success:
                         created_files.append({"path": f"{target_folder}/{path}" if target_folder else path, "type": project_file.file_type})
            
            return {
                "success": True,
                "status": "success",
                "message": f"Executed {len(results)} operations",
                "operations": results,
                "project_context": {
                    "created_files": created_files,
                    "project_name": project_name,
                    "context_read": read_files_list
                },
                "run_instructions": f"Files updated/created."
            }
            
        except Exception as e:
            logger.error(f"Direct execution failed: {e}")
            return {"success": False, "error": str(e)}

    async def execute_agent_instruction(self, user_request: str, tools: List[Any] = None) -> Dict[str, Any]:
        """
        Execute an instruction using the Agent Loop (Think -> Act -> Observe).
        Use this for sequential tasks or tasks requiring tool use.
        """
        logger.info(f"🚀 Starting Agent Execution for: {user_request}")
        
        # 1. Prepare Tools
        # 1. Prepare Tools
        # Combine local registry tools + dynamic tools passed in
        # We need both map (for execution) and schemas (for LLM)
        available_tools = registry.get_tools_map()
        gemini_tools = registry.get_all_schemas()
        
        # Add External MCP Tools (Dynamic Routing)
        from surequoder.tools.mcp_client import mcp_service
        from surequoder.services.mcp_server_manager import MCPServerManager
        try:
             # Initialize connection if needed (lazy load)
             await mcp_service.initialize()
             
             # Dynamic Routing: Get servers relevant to the prompt
             relevant_servers = MCPServerManager.get_relevant_servers(user_request)
             
             # Fetch tools only from relevant servers
             external_tools = await mcp_service.get_all_tools(relevant_servers)
             
             if external_tools:
                 logger.info(f"Adding {len(external_tools)} external MCP tools from servers: {[s['name'] for s in relevant_servers]}")
                 gemini_tools.extend(external_tools)
        except Exception as e:
             logger.error(f"Failed to load MCP tools: {e}")
        
        # 1.5 Inject Server Context (if available)
        server_context = ""
        try:
             # Check if we have relevant servers
             if 'relevant_servers' in locals() and relevant_servers:
                 for s in relevant_servers:
                     ctx = s.get('context', '')
                     if ctx:
                         server_context += f"\n\n--- INSTRUCTIONS FROM SERVER: {s['name']} ---\n{ctx}\n"
                         logger.info(f"💡 Injected Context from Server: {s['name']}")
        except Exception:
             pass
        
        # 2. Initialize Prompt & History
        # We maintain a temporary history for this execution loop
        current_history = f"GOAL: {user_request}\n{server_context}\n\nYou are an AI Agent with access to tools. Solve the goal step-by-step."
        
        step_logs = []
        
        # Get LLM Provider - use user-selected config if set, else default
        if self._llm_config_id:
            llm = LLMManager.get_client_by_config_id(self._llm_config_id)
        else:
            llm = LLMManager.get_llm_client()
        
        for i in range(self.max_iterations):
            logger.info(f"🔄 Agent Step {i+1}/{self.max_iterations}")
            
            # 3. Call LLM with rotation support (Phase 5: Unified rotation)
            response = await self._rate_limited_api_call(current_history, tools=gemini_tools)
            
            if not response or not response.get("success"):
                logger.error(f"❌ Agent step failed: {response.get('error') if response else 'Unknown'}")
                return {"success": False, "error": response.get("error") if response else "All LLM keys/providers failed."}

            if not response or not response.get("success"):
                return {"success": False, "error": response.get("error") if response else "All keys failed"}
                
            # Log Token Usage
            self._log_token_usage(response, f"Agent Step {i+1}")
            
            # 4. Handle Function Call
            if "function_call" in response:
                fc = response["function_call"]
                func_name = fc["name"]
                func_args = fc["args"]
                
                logger.info(f"🛠️ Tool Call: {func_name}({func_args})")
                step_logs.append(f"Call: {func_name}")
                
                # Execute
                tool_func = available_tools.get(func_name)
                if tool_func:
                    try:
                        # Execute Tool
                        if asyncio.iscoroutinefunction(tool_func):
                            result = await tool_func(**func_args)
                        else:
                            result = tool_func(**func_args)
                            
                        # Format observation
                        observation = f"Tool '{func_name}' returned: {result}"
                    except Exception as e:
                        observation = f"Tool '{func_name}' failed: {e}"
                else:
                    # Try executing via MCP Service
                    try:
                        from surequoder.tools.mcp_client import mcp_service
                        mcp_log = f"\n🛠️ Attempting MCP Tool Call: {func_name}\nArguments: {func_args}\n"
                        logger.info(mcp_log)
                        step_logs.append(mcp_log)
                        
                        result = await mcp_service.call_tool(func_name, func_args)
                        
                        mcp_result_log = f"\n✅ MCP Tool '{func_name}' returned successfully.\n"
                        logger.info(mcp_result_log)
                        step_logs.append(mcp_result_log)
                        
                        observation = f"MCP Tool '{func_name}' returned: {result}"
                    except Exception as e:
                        error_log = f"\n❌ MCP Tool '{func_name}' failed: {e}\n"
                        logger.error(error_log)
                        step_logs.append(error_log)
                        observation = f"Error: Tool '{func_name}' not found locally or via MCP. Error: {e}"
                    
                # Append to history for next turn
                current_history += f"\n\nASSISTANT (Tool Call): {func_name}({func_args})"
                current_history += f"\nOBSERVATION: {observation}"
                
            # 5. Handle Final Answer (Text)
            elif "content" in response:
                final_answer = response["content"]
                logger.info("✅ Agent Finished")
                return {
                    "success": True, 
                    "response": final_answer,
                    "agent_logs": step_logs
                }
                
        return {"success": False, "error": "Max iterations reached without final answer."}


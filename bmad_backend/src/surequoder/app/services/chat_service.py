import json
import uuid
import time
import os
import logging
from pathlib import Path
from typing import Dict, List, Optional, Any
from datetime import datetime

logger = logging.getLogger(__name__)

class ChatService:
    def __init__(self, storage_dir: str = "chats"):
        # 1. Project Storage (Secondary / Backup)
        base_dir = Path(__file__).resolve().parent.parent.parent
        self.project_storage_path = base_dir / storage_dir
        self.project_storage_path.mkdir(parents=True, exist_ok=True)
        
        # 2. System Cache Storage (Primary / User Memory)
        # Using ~/.io8coder/chats
        self.system_storage_path = Path.home() / ".surecoder" / "chats"
        print("self.system_storage_path",self.system_storage_path)
        self.system_storage_path.mkdir(parents=True, exist_ok=True)
        
        logger.info(f"Chat Service Initialized.")
        logger.info(f"Primary (System): {self.system_storage_path}")
        logger.info(f"Secondary (Project): {self.project_storage_path}")

    def create_chat(self) -> str:
        """Create a new chat session and return its ID"""
        chat_id = str(uuid.uuid4())
        chat_data = {
            "chat_id": chat_id,
            "created_at": time.time(),
            "updated_at": time.time(),
            "messages": []
        }
        self._save_chat_file(chat_id, chat_data)
        logger.info(f"Created new chat session: {chat_id}")
        return chat_id

    def get_chat(self, chat_id: str) -> Optional[Dict[str, Any]]:
        """Retrieve a chat session by ID (Prefer System Cache)"""
        # Try System Cache First (User Memory)
        system_file = self.system_storage_path / f"{chat_id}.json"
        
        if system_file.exists():
            try:
                content = system_file.read_text(encoding='utf-8')
                return json.loads(content)
            except Exception as e:
                logger.warning(f"Failed to load from System Cache {chat_id}: {e}")
        
        # Fallback to Project Storage
        project_file = self.project_storage_path / f"{chat_id}.json"
        if project_file.exists():
            try:
                content = project_file.read_text(encoding='utf-8')
                # If found in project but not system, maybe restore to system?
                # For now, just return.
                return json.loads(content)
            except Exception as e:
                logger.error(f"Failed to load from Project Storage {chat_id}: {e}")
                
        return None

    def save_message(self, chat_id: str, role: str, content: str, metadata: Dict[str, Any] = None) -> bool:
        """Append a message to a chat session"""
        chat_data = self.get_chat(chat_id)
        if not chat_data:
            logger.warning(f"Attempted to save message to non-existent chat {chat_id}")
            return False
            
        message = {
            "role": role, # 'user' or 'model' (or agent name)
            "content": content,
            "timestamp": time.time(),
            "metadata": metadata or {}
        }
        
        chat_data["messages"].append(message)
        chat_data["updated_at"] = time.time()
        
        return self._save_chat_file(chat_id, chat_data)

    def update_metadata(self, chat_id: str, updates: Dict[str, Any]) -> bool:
        """Update session-level metadata"""
        chat_data = self.get_chat(chat_id)
        if not chat_data:
            return False
            
        if "metadata" not in chat_data:
            chat_data["metadata"] = {}
            
        chat_data["metadata"].update(updates)
        chat_data["updated_at"] = time.time()
        
        return self._save_chat_file(chat_id, chat_data)

    def get_metadata(self, chat_id: str) -> Dict[str, Any]:
        """Get session-level metadata"""
        chat_data = self.get_chat(chat_id)
        if not chat_data:
            return {}
        return chat_data.get("metadata", {})

    def delete_chat(self, chat_id: str) -> bool:
        """Delete a chat session from both system and project storage"""
        success = False
        # Remove from System
        system_file = self.system_storage_path / f"{chat_id}.json"
        system_context = self.system_storage_path / f"{chat_id}_context.json"
        
        try:
            if system_file.exists():
                system_file.unlink()
                success = True
            if system_context.exists():
                system_context.unlink()
        except Exception as e:
            logger.error(f"Failed to delete system chat file {chat_id}: {e}")

        # Remove from Project
        project_file = self.project_storage_path / f"{chat_id}.json"
        project_context = self.project_storage_path / f"{chat_id}_context.json"
        
        try:
            if project_file.exists():
                project_file.unlink()
                success = True
            if project_context.exists():
                project_context.unlink()
        except Exception as e:
            logger.warning(f"Failed to delete project chat file {chat_id}: {e}")
            
        return success

    def rename_chat(self, chat_id: str, new_title: str) -> bool:
        """Rename a chat session by updating its title in metadata"""
        return self.update_metadata(chat_id, {"title": new_title})

    def save_context_message(self, chat_id: str, role: str, content: str) -> bool:
        """Append a message to the SHADOW CONTEXT file (Optimized for LLM)"""
        # Read or init context file
        context_data = self._get_chat_file(chat_id, suffix="_context")
        
        if not context_data:
            # If no context file exists yet, try to initialize it from main chat or simple init
            context_data = {
                "chat_id": chat_id,
                "created_at": time.time(),
                "updated_at": time.time(),
                "messages": []
            }
            
        message = {
            "role": role,
            "content": content,
            "timestamp": time.time()
        }
        context_data["messages"].append(message)
        context_data["updated_at"] = time.time()
        
        return self._save_chat_file(chat_id, context_data, suffix="_context")

    def _get_chat_file(self, chat_id: str, suffix: str = "") -> Optional[Dict[str, Any]]:
        """Helper to get chat data from system/project with optional suffix"""
        filename = f"{chat_id}{suffix}.json"
        
        # Try System
        system_file = self.system_storage_path / filename
        if system_file.exists():
            try:
                return json.loads(system_file.read_text(encoding='utf-8'))
            except: pass
            
        # Try Project
        project_file = self.project_storage_path / filename
        if project_file.exists():
             try:
                return json.loads(project_file.read_text(encoding='utf-8'))
             except: pass
             
        return None

    def _save_chat_file(self, chat_id: str, data: Dict[str, Any], suffix: str = "") -> bool:
        """Helper to write chat file safely to BOTH locations"""
        json_str = json.dumps(data, indent=2)
        filename = f"{chat_id}{suffix}.json"
        success = False
        
        # 1. Write to System Cache (Primary)
        try:
            system_file = self.system_storage_path / filename
            system_file.write_text(json_str, encoding='utf-8')
            success = True
        except Exception as e:
            logger.error(f"Failed to write to System Cache {filename}: {e}")
            
        # 2. Write to Project Storage (Secondary)
        try:
            project_file = self.project_storage_path / filename
            project_file.write_text(json_str, encoding='utf-8')
            success = True
        except Exception as e:
            logger.warning(f"Failed to write to Project Storage {filename}: {e}")
            
        return success
            
    def get_context_string(self, chat_id: str, limit: int = 10) -> str:
        """Get formatted context string for LLM injection (Prefer Shadow Context)"""
        # Try to get Shadow Context first
        chat = self._get_chat_file(chat_id, suffix="_context")
        
        # If no shadow context, fall back to main chat
        if not chat:
             chat = self.get_chat(chat_id)
             
        if not chat or not chat.get("messages"):
            return ""
        
        messages = chat["messages"][-limit:]
        context_parts = []
        
        for msg in messages:
            role = msg.get("role", "unknown").upper()
            content = msg.get("content", "")
            context_parts.append(f"[{role}]: {content}")
            
        return "\n\n".join(context_parts)
    def list_chats(self) -> List[Dict[str, Any]]:
        """List all chat sessions from System and Project storage"""
        chats = {}
        
        # 1. Scan System Storage (Primary)
        if self.system_storage_path.exists():
            for file in self.system_storage_path.glob("*.json"):
                if file.stem.endswith("_context"):
                    continue
                try:
                    chat_data = json.loads(file.read_text(encoding='utf-8'))
                    chat_id = chat_data.get("chat_id")
                    if chat_id:
                        chats[chat_id] = {
                            "chat_id": chat_id,
                            "created_at": chat_data.get("created_at"),
                            "updated_at": chat_data.get("updated_at"),
                            "title": chat_data.get("metadata", {}).get("title") or (chat_data.get("messages", [{}])[0].get("content", "New Chat")[:50] if chat_data.get("messages") else "Empty Chat"),
                            "metadata": chat_data.get("metadata", {}),
                            "message_count": len(chat_data.get("messages", []))
                        }
                except Exception as e:
                    logger.warning(f"Failed to parse chat file {file}: {e}")
                    
        # 2. Scan Project Storage (Secondary)
        if self.project_storage_path.exists():
            for file in self.project_storage_path.glob("*.json"):
                if file.stem.endswith("_context"):
                    continue
                try:
                    chat_id = file.stem
                    if chat_id not in chats:
                        chat_data = json.loads(file.read_text(encoding='utf-8'))
                        chats[chat_id] = {
                            "chat_id": chat_id,
                            "created_at": chat_data.get("created_at"),
                            "updated_at": chat_data.get("updated_at"),
                            "title": chat_data.get("metadata", {}).get("title") or (chat_data.get("messages", [{}])[0].get("content", "New Chat")[:50] if chat_data.get("messages") else "Empty Chat"),
                            "metadata": chat_data.get("metadata", {}),
                            "message_count": len(chat_data.get("messages", []))
                        }
                except Exception as e:
                    logger.warning(f"Failed to parse chat file {file}: {e}")
                    
        # Sort by updated_at descending
        return sorted(chats.values(), key=lambda x: x.get("updated_at", 0), reverse=True)

from typing import List, Dict, Optional
import logging
from surequoder.database import get_db_connection

logger = logging.getLogger("ide.mcp_manager")

class MCPServerManager:
    """
    Manages MCP Server configurations in the database.
    Supports Keyword-based Routing.
    """
    
    @staticmethod
    def add_server(name: str, url: str, type: str, keywords: str, context: Optional[str] = "", token: Optional[str] = None) -> int:
        """Add a new MCP server"""
        conn = None
        try:
            conn = get_db_connection()
            cursor = conn.cursor()
            # Explicitly include is_active since get_all_servers filters by it
            cursor.execute(
                "INSERT INTO mcp_servers (name, url, type, keywords, context, token, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (name, url, type, keywords, context, token, 1)
            )
            server_id = cursor.lastrowid
            conn.commit()
            logger.info(f"✅ Added MCP Server: {name}")
            return server_id
        except Exception as e:
            logger.error(f"Failed to add server {name}: {e}")
            raise
        finally:
            if conn:
                conn.close()

    @staticmethod
    def update_server(server_id: int, data: Dict) -> bool:
        """Update a specific server with provided data"""
        conn = None
        try:
            conn = get_db_connection()
            cursor = conn.cursor()
            
            # Fields to update
            fields = []
            values = []
            
            allowed_fields = ['name', 'url', 'type', 'keywords', 'context', 'token', 'is_active']
            for field in allowed_fields:
                if field in data:
                    fields.append(f"{field} = ?")
                    values.append(data[field])
            
            if not fields:
                return False
                
            values.append(server_id)
            query = f"UPDATE mcp_servers SET {', '.join(fields)} WHERE id = ?"
            cursor.execute(query, tuple(values))
            conn.commit()
            return True
        except Exception as e:
            logger.error(f"Failed to update server {server_id}: {e}")
            raise
        finally:
            if conn:
                conn.close()

    @staticmethod
    def get_all_servers() -> List[Dict]:
        """Get all active servers"""
        conn = None
        try:
            conn = get_db_connection()
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM mcp_servers")
            rows = cursor.fetchall()
            return [dict(row) for row in rows]
        except Exception as e:
            logger.error(f"Failed to get servers: {e}")
            raise
        finally:
            if conn:
                conn.close()

    @staticmethod
    def get_relevant_servers(prompt: str) -> List[Dict]:
        """
        Smart Routing: Return servers whose keywords match the prompt.
        If no keywords match, return specific default servers or All (configurable).
        """
        all_servers = MCPServerManager.get_all_servers()
        relevant = []
        
        prompt_lower = prompt.lower()
        
        logger.info(f"🔍 Routing Prompt: '{prompt[:50]}...'")
        
        for server in all_servers:
            keywords_str = server.get('keywords', '')
            if not keywords_str:
                continue
                
            keywords = [k.strip().lower() for k in keywords_str.split(',') if k.strip()]
            
            # Check if ANY keyword is in the prompt OR if wildcard '*' is present
            if '*' in keywords:
                logger.info(f"  -> Matched Server '{server['name']}' (Wildcard *)")
                relevant.append(server)
                continue

            matches = [k for k in keywords if k in prompt_lower]
            if matches:
                logger.info(f"  -> Matched Server '{server['name']}' (Keywords: {matches})")
                relevant.append(server)
        
        if not relevant:
            logger.info("  -> No direct keyword matches. Strict Mode: Returning empty list.")
            return []
            
        return relevant

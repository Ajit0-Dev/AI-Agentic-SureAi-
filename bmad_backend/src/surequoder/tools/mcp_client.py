import asyncio
from typing import List, Dict, Any, Optional
from mcp import ClientSession
from mcp.client.sse import sse_client
from mcp.client.stdio import stdio_client, StdioServerParameters
import logging
import os
import json
from pathlib import Path

logger = logging.getLogger("ide.mcp")

from surequoder.services.mcp_server_manager import MCPServerManager

class MCPClientService:
    def __init__(self):
        # Fully dynamic, no local config reliance
        pass

    def _get_headers(self, server: Dict) -> Dict[str, str]:
        """Helper to construct headers with authorization if token exists"""
        headers = {}
        token = server.get('token')
        if token and token.strip():
            logger.info(f"🗝️ Using Authorization Token for server: {server.get('name')}")
            headers["Authorization"] = f"Bearer {token}"
        return headers
        
    async def initialize(self):
        # DB is self-initializing
        pass

    async def get_all_tools(self, servers: List[Dict] = None) -> List[Dict[str, Any]]:
        """
        Return all tools from specific servers.
        Args:
            servers: List of server dicts (from MCPServerManager). 
                     If None, fetches ALL active servers (Fallback).
        """
        all_tools = []
        
        target_servers = servers if servers else MCPServerManager.get_all_servers()
        
        for server in target_servers:
            name = server['name']
            url = server['url']
            server_type = server['type']
            
            if server_type == "sse":
                try:
                    logger.info(f"MCP: fetching tools from {name}...")
                    # Transient connection context
                    headers = self._get_headers(server)
                    async with sse_client(url, headers=headers) as streams:
                        read_stream, write_stream = streams
                        async with ClientSession(read_stream, write_stream) as session:
                             await session.initialize()
                             result = await session.list_tools()
                             
                             for tool in result.tools:
                                 gemini_tool = {
                                     "name": tool.name, 
                                     "description": tool.description,
                                     "parameters": tool.inputSchema,
                                     "mcp_server": name # Tag for router
                                 }
                                 all_tools.append(gemini_tool)
                                 
                except Exception as server_err:
                    err_msg = str(server_err)
                    if "Content-Type" in err_msg and "text/event-stream" in err_msg:
                        logger.error(f"❌ MCP Protocol Mismatch for {name}: {url} appears to be a standard REST API, not an MCP SSE server. (Expected 'text/event-stream', got 'application/json')")
                    else:
                        logger.error(f"MCP Tool List Failed for {name}: {server_err}")
            
        return all_tools

    async def call_tool(self, tool_name: str, arguments: Dict[str, Any]) -> Any:
        """Find capable server and call tool (stateless connection)"""
        
        # In DB mode, we don't know WHICH server has the tool unless we check.
        # But we can iterate active servers or assume uniqueness.
        # Ideally, 'get_all_tools' result should be cached or passed.
        # For robustness, we check all active servers.
        
        servers = MCPServerManager.get_all_servers()
        last_error = None
        
        for server in servers:
             name = server['name']
             url = server['url']
             server_type = server['type']
             
             if server_type == "sse":
                 try:
                     headers = self._get_headers(server)
                     async with sse_client(url, headers=headers) as streams:
                        read_stream, write_stream = streams
                        async with ClientSession(read_stream, write_stream) as session:
                            await session.initialize()
                            
                            # Check if tool exists here
                            available = await session.list_tools()
                            if any(t.name == tool_name for t in available.tools):
                                logger.info(f"\n[MCP API CALL] Executing tool '{tool_name}' on server '{name}' (URL: {url})\n")
                                result = await session.call_tool(tool_name, arguments)
                                return result
                                
                 except Exception as e:
                     # logger.warning(f"Tool not on {name} or failed: {e}")
                     last_error = e
                     continue
        
        raise ValueError(f"Tool {tool_name} execution failed or not found on any active server. Last error: {last_error}")

# Global Instance
mcp_service = MCPClientService()

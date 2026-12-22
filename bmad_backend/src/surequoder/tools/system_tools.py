import asyncio
from .tool_registry import registry
from surequoder.services.mcp_server_manager import MCPServerManager
import logging

logger = logging.getLogger("ide.system_tools")

@registry.register
async def execute_shell_command(command: str) -> str:
    """
    Execute a shell command asynchronously.
    Use this for 'pwd', 'curl', 'git', or other system CLI tools.
    
    Args:
        command: The full command string to execute.
    
    Returns:
        The stdout of the command or error message.
    """
    try:
        # Create subprocess
        process = await asyncio.create_subprocess_shell(
            command,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        
        # Wait for finish
        stdout, stderr = await process.communicate()
        
        # Decode
        stdout_str = stdout.decode().strip()
        stderr_str = stderr.decode().strip()
        
        if process.returncode == 0:
            return stdout_str
        else:
            return f"Command Failed (Exit Code {process.returncode}):\nSTDOUT: {stdout_str}\nSTDERR: {stderr_str}"
            
    except Exception as e:
        return f"Execution Error: {str(e)}"
@registry.register
async def fetch_api_data(url: str, method: str = "GET", payload: str = None) -> str:
    """
    Fetch data from a REST API (One-shot request).
    Use this for simple APIs that don't need persistent MCP connections.
    
    Args:
        url: The API endpoint URL.
        method: HTTP method (GET, POST, etc). Default is GET.
        payload: Optional JSON string body for POST/PUT.
    """
    import httpx
    import json
    try:
        # MCP-Aware Token Injection
        headers = {}
        try:
            servers = MCPServerManager.get_all_servers()
            for server in servers:
                server_url = server.get('url', '')
                # If target URL starts with the MCP server base URL, use its token
                if server_url and url.startswith(server_url):
                    token = server.get('token')
                    if token and token.strip():
                        logger.info(f"🗝️ Injecting MCP Token for API call to: {url}")
                        headers["Authorization"] = f"Bearer {token}"
                        break
        except Exception as db_err:
            logger.error(f"Failed to lookup MCP tokens: {db_err}")

        async with httpx.AsyncClient(timeout=30.0, headers=headers) as client:
            if method.upper() == "GET":
                response = await client.get(url)
            else:
                data = json.loads(payload) if payload else None
                response = await client.request(method, url, json=data)
            
            response.raise_for_status()
            # Return raw text or pretty JSON
            try:
                data = response.json()
                return json.dumps(data, indent=2)
            except:
                return response.text
    except Exception as e:
        return f"API Fetch Error: {str(e)}"

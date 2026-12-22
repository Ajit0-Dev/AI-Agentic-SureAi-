from flask import Blueprint, request, jsonify
from surequoder.services.mcp_server_manager import MCPServerManager
from surequoder.database import get_db_connection
import logging
from typing import Optional, Dict, Any

mcp_bp = Blueprint('mcp_endpoints', __name__, url_prefix='/api/surequoder/mcp')
logger = logging.getLogger("ide.mcp_endpoints")

@mcp_bp.route("/server", methods=['POST'])
def add_mcp_server():
    """Register a new MCP server"""
    data = request.get_json()
    if not data:
        return jsonify({"error": "Missing JSON body"}), 400
    
    # Validation
    if 'name' not in data or 'url' not in data:
        return jsonify({"error": "Missing required fields: name, url"}), 400
        
    try:
        server_id = MCPServerManager.add_server(
            data['name'], 
            data['url'], 
            data.get('type', 'sse'), 
            data.get('keywords', ''), 
            data.get('context', ''),
            data.get('token')
        )
        return jsonify({"success": True, "id": server_id, "message": f"Server {data['name']} added"})
    except Exception as e:
        logger.error(f"Error adding server: {e}")
        return jsonify({"error": str(e)}), 500

@mcp_bp.route("/server/<int:server_id>", methods=['PUT'])
def update_mcp_server(server_id):
    """Update MCP server details"""
    data = request.get_json()
    if not data:
        return jsonify({"error": "Missing JSON body"}), 400
        
    try:
        MCPServerManager.update_server(server_id, data)
        return jsonify({"success": True, "message": "Server updated"})
    except Exception as e:
        logger.error(f"Error updating server: {e}")
        return jsonify({"error": str(e)}), 500

@mcp_bp.route("/servers", methods=['GET'])
def list_mcp_servers():
    """List all configured MCP servers"""
    try:
        servers = MCPServerManager.get_all_servers()
        return jsonify(servers)
    except Exception as e:
        logger.error(f"Error listing servers: {e}")
        return jsonify({"error": str(e)}), 500

@mcp_bp.route("/server/<int:server_id>", methods=['DELETE'])
def delete_mcp_server(server_id):
    """Delete an MCP server by ID"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM mcp_servers WHERE id = ?", (server_id,))
        conn.commit()
        conn.close()
        return jsonify({"success": True, "message": "Server deleted"})
    except Exception as e:
        logger.error(f"Error deleting server: {e}")
        return jsonify({"error": str(e)}), 500

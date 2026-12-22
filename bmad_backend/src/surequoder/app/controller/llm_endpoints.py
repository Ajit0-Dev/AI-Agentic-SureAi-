from flask import Blueprint, request, jsonify
from surequoder.llm_manager import LLMManager
import logging
from typing import Optional, Dict, Any

llm_bp = Blueprint('llm_endpoints', __name__, url_prefix='/api/llm')
logger = logging.getLogger(__name__)

# --- Helper for Validation ---
def validate_json(required_fields):
    data = request.get_json()
    if not data:
        return None, jsonify({"error": "Missing JSON body"}), 400
    for field in required_fields:
        if field not in data:
            return None, jsonify({"error": f"Missing field: {field}"}), 400
    return data, None, None

@llm_bp.route("/config", methods=['POST'])
def add_llm_config():
    """Add a new LLM configuration"""
    data, error_resp, code = validate_json(['provider_name', 'model_name'])
    if error_resp: return error_resp, code
    
    # API key is optional for Local models
    api_key = data.get('api_key', '')
    
    try:
        logger.info(f"Adding LLM Config. Data: {data}") # Debug log
        
        config_id = LLMManager.add_config(
            provider_name=data['provider_name'],
            api_key=api_key,
            model_name=data['model_name'],
            base_url=data.get('base_url'),
            is_default=data.get('is_default', False),
            priority=data.get('priority', 10),
            enabled=data.get('enabled', True)
        )
        
        # Fetch the created config to return full details
        new_config = LLMManager.get_config(config_id)
        
        return jsonify({
            "success": True, 
            "id": config_id, 
            "message": "Configuration added",
            "config": new_config
        })
    except Exception as e:
        logger.error(f"Error adding config: {e}")
        return jsonify({"error": str(e)}), 500

@llm_bp.route("/config", methods=['GET'])
def get_llm_configs():
    """Get all LLM configurations"""
    try:
        configs = LLMManager.get_configs()
        return jsonify(configs)
    except Exception as e:
        logger.error(f"Error fetching configs: {e}")
        return jsonify({"error": str(e)}), 500

@llm_bp.route("/config/<int:config_id>", methods=['GET'])
def get_llm_config(config_id):
    """Get a specific LLM configuration"""
    try:
        config = LLMManager.get_config(config_id)
        if not config:
            return jsonify({"error": "Configuration not found"}), 404
        return jsonify(config)
    except Exception as e:
        logger.error(f"Error fetching config {config_id}: {e}")
        return jsonify({"error": str(e)}), 500

@llm_bp.route("/config/<int:config_id>", methods=['PUT'])
def update_llm_config(config_id):
    """Update an existing LLM configuration"""
    data = request.get_json() or {}
    try:
        success = LLMManager.update_config(
            config_id=config_id,
            provider_name=data.get('provider_name'),
            api_key=data.get('api_key'),
            model_name=data.get('model_name'),
            base_url=data.get('base_url'),
            is_default=data.get('is_default')
        )
        if not success:
            return jsonify({"error": "Configuration not found or not updated"}), 404
        return jsonify({"success": True, "message": "Configuration updated"})
    except Exception as e:
        logger.error(f"Error updating config {config_id}: {e}")
        return jsonify({"error": str(e)}), 500

@llm_bp.route("/config/<int:config_id>", methods=['DELETE'])
def delete_llm_config(config_id):
    """Delete an LLM configuration"""
    cleanup_key = request.args.get('cleanup_key', 'false').lower() == 'true'
    try:
        success = LLMManager.delete_config(config_id, cleanup_key=cleanup_key)
        if not success:
            return jsonify({"error": "Configuration not found"}), 404
        return jsonify({"success": True, "message": "Configuration deleted"})
    except Exception as e:
        logger.error(f"Error deleting config {config_id}: {e}")
        return jsonify({"error": str(e)}), 500

@llm_bp.route("/config/default", methods=['PUT'])
def set_default_config():
    """Set the default LLM configuration"""
    data, error_resp, code = validate_json(['config_id'])
    if error_resp: return error_resp, code
    
    try:
        LLMManager.set_default(data['config_id'])
        return jsonify({"success": True, "message": "Default configuration updated"})
    except Exception as e:
        logger.error(f"Error setting default: {e}")
        return jsonify({"error": str(e)}), 500

@llm_bp.route("/config/reorder", methods=['POST'])
def reorder_llm_configs():
    """Reorder LLM configurations to change their priority"""
    data, error_resp, code = validate_json(['ordered_ids'])
    if error_resp: return error_resp, code

    ordered_ids = data['ordered_ids']
    if not isinstance(ordered_ids, list) or not all(isinstance(i, int) for i in ordered_ids):
        return jsonify({"error": "ordered_ids must be a list of integers"}), 400

    try:
        success = LLMManager.reorder_configs(ordered_ids)
        if success:
            return jsonify({"success": True, "message": "Configurations reordered successfully"})
        else:
            logger.error(f"Failed to reorder configs for IDs: {ordered_ids}")
            return jsonify({"error": "Failed to reorder configurations"}), 500
    except Exception as e:
        logger.error(f"Error reordering configs: {str(e)}")
        return jsonify({"error": str(e)}), 500

@llm_bp.route("/config/validate", methods=['POST'])
def validate_connection():
    """Test connection to a provider (especially Local ones)"""
    data = request.get_json()
    base_url = data.get('base_url')
    # provider = data.get('provider_name', 'openai')
    api_key = data.get('api_key', 'dummy')
    
    if not base_url:
        return jsonify({"success": False, "error": "Base URL is required"}), 400
        
    try:
        # Try to list models to verify connection
        from openai import OpenAI
        client = OpenAI(base_url=base_url, api_key=api_key)
        client.models.list()
        
        return jsonify({"success": True, "message": "Connection Successful!"})
    except Exception as e:
        logger.error(f"Validation failed: {e}")
        return jsonify({"success": False, "error": f"Connection failed: {str(e)}"}), 400

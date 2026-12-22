from flask import Blueprint, request, jsonify, make_response
import logging
from typing import Optional
from pydantic import ValidationError

# Import Service and Model
from surequoder.app.services.aiconfig_service import AIConfigService, ChatRequest
# Import ChatService for history endpoint
from surequoder.app.services.chat_service import ChatService

# Define Flask Blueprint
ai_bp = Blueprint('ai_chatbot', __name__, url_prefix='/api/ai')
logger = logging.getLogger("ide.ai")

# Initialize Services
try:
    ai_service = AIConfigService()
    chat_service = ChatService()
except Exception as e:
    logger.error(f"Failed to initialize AI Services: {e}")
    ai_service = None
    chat_service = None

@ai_bp.route("/chat", methods=['POST'])
async def chat_with_ai():
    """Chat with AI - Delegates to AIConfigService"""
    if not ai_service:
        return jsonify({"error": "AI Service not initialized"}), 503
        
    try:
        # Pydantic Validation
        data = request.get_json()
        if not data:
            return jsonify({"error": "Missing JSON body"}), 400
            
        chat_request = ChatRequest(**data)
        
        # Delegate logic
        response_data = await ai_service.chat_with_ai(chat_request)
        return jsonify(response_data)
        
    except ValidationError as ve:
        return jsonify({"error": "Validation Error", "details": ve.errors()}), 422
    except Exception as e:
        logger.exception("Endpoint Request Failed: %s", e)
        return jsonify({"error": str(e)}), 500

@ai_bp.route("/chat/<chat_id>", methods=['GET'])
def get_chat_history(chat_id):
    """Get full chat history with Browser Caching support (ETag)"""
    if not chat_service:
        return jsonify({"error": "Chat Service not initialized"}), 503
        
    chat = chat_service.get_chat(chat_id)
    if not chat:
        return jsonify({"error": "Chat not found"}), 404
        
    updated_at = chat.get("updated_at", 0)
    etag = f'"{chat_id}-{updated_at}"' 
    
    # Check Conditional GET (If-None-Match)
    if_none_match = request.headers.get('If-None-Match')
    if if_none_match and if_none_match == etag:
        return make_response('', 304)
    
    response = make_response(jsonify(chat))
    response.headers["ETag"] = etag
    response.headers["Cache-Control"] = "private, max-age=60"
    
    return response
@ai_bp.route("/chats", methods=['GET'])
def list_chats_endpoint():
    """List all chat sessions"""
    if not chat_service:
        return jsonify({"error": "Chat Service not initialized"}), 503
        
    try:
        chats = chat_service.list_chats()
        return jsonify({"chats": chats})
    except Exception as e:
        logger.exception("Failed to list chats: %s", e)
        return jsonify({"error": str(e)}), 500

@ai_bp.route("/chat/<chat_id>", methods=['DELETE'])
def delete_chat_endpoint(chat_id):
    """Delete a chat session"""
    if not chat_service:
        return jsonify({"error": "Chat Service not initialized"}), 503
        
    try:
        success = chat_service.delete_chat(chat_id)
        if success:
            return jsonify({"success": True, "message": "Chat deleted successfully"})
        return jsonify({"error": "Chat not found or failed to delete"}), 404
    except Exception as e:
        logger.exception("Failed to delete chat: %s", e)
        return jsonify({"error": str(e)}), 500

@ai_bp.route("/chat/<chat_id>", methods=['PATCH'])
def rename_chat_endpoint(chat_id):
    """Rename a chat session"""
    if not chat_service:
        return jsonify({"error": "Chat Service not initialized"}), 503
        
    try:
        data = request.get_json()
        new_title = data.get("title")
        if not new_title:
            return jsonify({"error": "title is required"}), 400
            
        success = chat_service.rename_chat(chat_id, new_title)
        if success:
            return jsonify({"success": True, "title": new_title})
        return jsonify({"error": "Chat not found"}), 404
    except Exception as e:
        logger.exception("Failed to rename chat: %s", e)
        return jsonify({"error": str(e)}), 500


import logging
from typing import Dict, Any, Optional

# Import controller logic
# Note: We assume surequoder is importable (it has __init__.py)
try:
    from surequoder.app.controller.ai_endpoints import execute_agent_mode, ChatRequest
except ImportError:
    # Fallback/Retry logic or specific path handling if needed
    import sys
    import os
    # Try adding current directory to path if not present (though adapter handles this)
    pass

logger = logging.getLogger(__name__)

async def run_agent_mode(message: str, context: Optional[str] = "", chat_id: Optional[str] = None) -> Dict[str, Any]:
    """
    Execute SureQuoder's Agent Mode programmatically.
    
    Args:
        message: The user prompt/instruction.
        context: Optional conversation context to prepend/inject.
        chat_id: Optional persistent chat ID.
        
    Returns:
        Dict containing success status and response.
    """
    logger.info(f"🚀 SureQuoder API: Running Agent Mode for message: {message[:50]}...")
    
    # Construct Request Object
    request = ChatRequest(
        message=message,
        mode="agent",
        context=context,
        chat_id=chat_id
    )
    
    # Execute Logic
    # execute_agent_mode returns a dict
    result = await execute_agent_mode(request, context or "")
    
    return result

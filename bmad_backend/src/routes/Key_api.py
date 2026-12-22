from flask import Blueprint, Flask, request, jsonify
from flask_cors import cross_origin
import google.generativeai as genai
# Create Blueprint
bmad_bp = Blueprint('bmad', __name__)

app = Flask(__name__)

# -----------------------------------
# Gemini Key Validation API
# -----------------------------------
@bmad_bp.route('/api/keys/validate', methods=['POST'])
@cross_origin()
def validate_gemini_key():
    """
    Validate a Gemini API key by making a test call.
    Fully integrated with SureAi structure.
    """
    try:
        data = request.get_json()
        if not data or "api_key" not in data:
            return jsonify({"error": "api_key is required"}), 400

        api_key = data["api_key"]

        # ----------------------------
        # Try using Google Generative AI client
        # ----------------------------
        import google.generativeai as genai

        try:
            genai.configure(api_key=api_key)

            # Make a small, cheap test request
            model = genai.GenerativeModel("gemini-1.5-flash")
            model.generate_content("ping")

            return jsonify({
                "valid": True,
                "message": "API key is valid",
                "last4": api_key[-4:]
            }), 200

        except Exception as e:
            logger.warning(f"Gemini API key validation failed: {e}")
            return jsonify({
                "valid": False,
                "message": str(e)
            }), 200

    except Exception as e:
        logger.error(f"Error validating Gemini API key: {e}")
        return jsonify({"error": "Internal server error"}), 500


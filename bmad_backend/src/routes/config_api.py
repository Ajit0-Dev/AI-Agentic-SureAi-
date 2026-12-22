from flask import Blueprint, request, jsonify
from src.models.user import db
from src.models.app_config import AppConfig
from flask_cors import cross_origin
import logging

logger = logging.getLogger(__name__)

config_bp = Blueprint('config_api', __name__)

@config_bp.route('/api/configuration', methods=['GET'])
@cross_origin()
def get_configuration():
    """Retrieve the application configuration (Singleton)"""
    try:
        config = AppConfig.query.first()
        if not config:
            # Return empty defaults if not exists
            return jsonify({
                'project_name': '',
                'api_keys': []
            })
        return jsonify(config.to_dict())
    except Exception as e:
        logger.error(f"Error fetching configuration: {e}")
        return jsonify({'error': str(e)}), 500

@config_bp.route('/api/configuration', methods=['POST'])
@cross_origin()
def update_configuration():
    """Update or create the application configuration (Singleton)"""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400
            
        project_name = data.get('project_name')
        api_keys = data.get('api_keys', [])
        
        config = AppConfig.query.first()
        if not config:
            # Create new singleton record
            config = AppConfig(
                project_name=project_name,
                api_keys=api_keys
            )
            db.session.add(config)
        else:
            # Update existing
            if project_name is not None:
                config.project_name = project_name
            if api_keys is not None:
                config.api_keys = api_keys
        
        db.session.commit()
        
        # Sync with SQLite Rotation DB
        try:
            from surequoder.llm_manager import LLMManager
            LLMManager.sync_with_app_config(api_keys)
        except Exception as sync_e:
            logger.error(f"⚠️ AppConfig saved but sync to Rotation DB failed: {sync_e}")

        return jsonify({
            'message': 'Configuration updated successfully and synced with rotation pool',
            'configuration': config.to_dict()
        })
    except Exception as e:
        db.session.rollback()
        logger.error(f"Error updating configuration: {e}")
        return jsonify({'error': str(e)}), 500

@config_bp.route('/api/configuration/reset-keys', methods=['POST'])
@cross_origin()
def reset_exhausted_keys():
    """Reset all exhausted API key statuses — used by the Reset Exhausted Keys button in the UI"""
    try:
        from surequoder.llm_manager import LLMManager
        reset_count = LLMManager.reset_exhausted_keys()
        return jsonify({
            'success': True,
            'message': f'Successfully reset {reset_count} exhausted key(s)',
            'reset_count': reset_count
        })
    except Exception as e:
        logger.error(f"Error resetting exhausted keys: {e}")
        return jsonify({'error': str(e)}), 500


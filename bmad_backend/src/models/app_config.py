from src.models.user import db
import json

class AppConfig(db.Model):
    """
    Model for general application configuration.
    This table will typically contain only one row (Singleton pattern).
    """
    __tablename__ = 'app_configs'
    
    id = db.Column(db.Integer, primary_key=True)
    project_name = db.Column(db.String(255), nullable=True)
    api_keys_json = db.Column(db.Text, nullable=True) # Stores a list of keys as JSON string
    exhausted_keys_json = db.Column(db.Text, nullable=True) # Stores a list of exhausted keys as JSON string
    
    def __repr__(self):
        return f'<AppConfig {self.project_name}>'
        
    @property
    def api_keys(self):
        """Get API keys as a list"""
        if not self.api_keys_json:
            return []
        try:
            return json.loads(self.api_keys_json)
        except Exception:
            return []
            
    @api_keys.setter
    def api_keys(self, value):
        """Set API keys from a list"""
        if value is None:
            self.api_keys_json = "[]"
        else:
            self.api_keys_json = json.dumps(value)

    @property
    def exhausted_keys(self):
        """Get exhausted API keys as a list"""
        if not self.exhausted_keys_json:
            return []
        try:
            return json.loads(self.exhausted_keys_json)
        except Exception:
            return []
            
    @exhausted_keys.setter
    def exhausted_keys(self, value):
        """Set exhausted API keys from a list"""
        if value is None:
            self.exhausted_keys_json = "[]"
        else:
            self.exhausted_keys_json = json.dumps(value)

    def mark_key_exhausted(self, api_key):
        """Mark a specific key as exhausted"""
        current_exhausted = self.exhausted_keys
        if api_key not in current_exhausted:
            current_exhausted.append(api_key)
            self.exhausted_keys = current_exhausted
            db.session.commit()

    def reset_exhausted_keys(self):
        """Reset the list of exhausted keys"""
        self.exhausted_keys = []
        db.session.commit()

    def to_dict(self):
        return {
            'id': self.id,
            'project_name': self.project_name,
            'api_keys': self.api_keys,
            'exhausted_keys': self.exhausted_keys
        }

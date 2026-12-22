import os
import sys

# Add current directory to path
sys.path.append(os.getcwd())

from src.main import flask_app
from src.models.app_config import AppConfig
from surequoder.llm_manager import LLMManager

def main():
    with flask_app.app_context():
        config = AppConfig.query.first()
        if config:
            print(f"Found {len(config.api_keys)} keys in AppConfig.")
            LLMManager.sync_with_app_config(config.api_keys)
            print("Sync complete.")
        else:
            print("No AppConfig found.")

if __name__ == "__main__":
    main()

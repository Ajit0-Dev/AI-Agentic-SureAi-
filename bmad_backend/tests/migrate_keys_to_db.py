import sqlite3
import json
import os
from pathlib import Path

# Paths
BASE_DIR = Path("C:/Users/admin/Desktop/SureAi/bmad_backend")
DB_PATH = BASE_DIR / "src/surequoder/ide_db.sqlite"
JSON_KEYS_PATH = BASE_DIR / "instance/gemini_api_keys.json"

def migrate():
    print("--- Starting Key Migration ---")
    if not DB_PATH.exists():
        print(f"ERROR: Database not found at {DB_PATH}")
        return

    conn = sqlite3.connect(str(DB_PATH))
    cursor = conn.cursor()

    # 1. Load keys from JSON file
    json_keys = []
    if JSON_KEYS_PATH.exists():
        try:
            with open(JSON_KEYS_PATH, 'r') as f:
                data = json.load(f)
                json_keys = data.get('api_keys', [])
            print(f"INFO: Found {len(json_keys)} keys in gemini_api_keys.json")
        except Exception as e:
            print(f"ERROR: Reading JSON keys: {e}")

    # 2. Sync to llm_configs
    added_count = 0
    skipped_count = 0
    
    for key in json_keys:
        try:
            # Check if key already exists
            cursor.execute("SELECT id FROM llm_configs WHERE api_key = ?", (key,))
            if cursor.fetchone():
                skipped_count += 1
                continue
            
            # Add new key
            cursor.execute(
                "INSERT INTO llm_configs (provider_name, api_key, model_name, is_default, enabled, is_exhausted) VALUES (?, ?, ?, ?, ?, ?)",
                ('gemini', key, 'gemini-2.5-flash', 0, 1, 0)
            )
            added_count += 1
        except Exception as e:
            print(f"ERROR: Adding key ...{key[-4:] if key else 'None'}: {e}")

    conn.commit()
    conn.close()

    print(f"--- Migration Results ---")
    print(f"INFO: Added: {added_count} new keys")
    print(f"INFO: Skipped: {skipped_count} existing keys")
    print(f"INFO: Migration complete.")

if __name__ == "__main__":
    migrate()

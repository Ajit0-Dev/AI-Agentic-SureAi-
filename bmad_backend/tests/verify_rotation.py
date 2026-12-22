import sqlite3
import os
import sys

# Add current directory and src to path
sys.path.append(os.getcwd())
sys.path.append(os.path.join(os.getcwd(), 'src'))

from surequoder.llm_manager import LLMManager
from surequoder.database import get_db_connection

def check_keys():
    conn = get_db_connection()
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT id, api_key, is_exhausted FROM llm_configs WHERE provider_name = 'gemini'")
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

def main():
    print("--- 1. Initial State ---")
    keys = check_keys()
    for k in keys:
        print(f"ID: {k['id']}, Key: ...{k['api_key'][-4:]}, Exhausted: {k['is_exhausted']}")
    
    if not keys:
        print("No keys found!")
        return

    test_key = keys[0]['api_key']
    print(f"\n--- 2. Exhausting key {keys[0]['id']} ---")
    result = LLMManager.rotate_key(test_key)
    print(f"Rotate key result: {result}")
    
    keys_after = check_keys()
    for k in keys_after:
        if k['api_key'] == test_key:
            print(f"ID: {k['id']}, Key: ...{k['api_key'][-4:]}, Exhausted: {k['is_exhausted']} (Should be 1)")
    
    print("\n--- 3. Resetting all keys ---")
    from src.main import flask_app
    with flask_app.app_context():
        reset_count = LLMManager.reset_exhausted_keys()
        print(f"Reset {reset_count} keys.")
    
    keys_final = check_keys()
    for k in keys_final:
        print(f"ID: {k['id']}, Key: ...{k['api_key'][-4:]}, Exhausted: {k['is_exhausted']} (Should be 0)")

if __name__ == "__main__":
    main()

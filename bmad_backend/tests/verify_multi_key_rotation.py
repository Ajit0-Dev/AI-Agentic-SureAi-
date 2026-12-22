import logging
import sqlite3
from pathlib import Path
import sys

# Add src to path
sys.path.append(str(Path("C:/Users/admin/Desktop/SureAi/bmad_backend/src")))

from surequoder.llm_manager import LLMManager
from surequoder.database import get_db_connection

logging.basicConfig(level=logging.INFO)

def test_rotation_logic():
    print("--- Testing Key Rotation with Multiple Keys ---")
    
    # 1. Check current state
    configs = LLMManager.get_ordered_configs()
    gemini_configs = [c for c in configs if c['provider_name'] == 'gemini']
    print(f"Found {len(gemini_configs)} enabled Gemini configs.")
    
    # Ensure our current default is the exhausted one for the test
    default_config = next((c for c in gemini_configs if c['is_default']), None)
    if default_config:
        print(f"Current default: ...{default_config['api_key'][-4:]} (Exhausted: {default_config['is_exhausted']})")
    
    # 2. Simulate what happened in the error logs:
    # A call fails with Key A. rotate_key(Key A) is called.
    current_key = default_config['api_key'] if default_config else "None"
    
    print(f"Simulating rotation for key: ...{current_key[-4:]}")
    success = LLMManager.rotate_key(current_key)
    
    if success:
        print("✅ SUCCESS: Key rotated to a new Gemini key.")
        new_configs = LLMManager.get_ordered_configs()
        new_default = next((c for c in new_configs if c['is_default']), None)
        print(f"New default: ...{new_default['api_key'][-4:]} (Exhausted: {new_default['is_exhausted']})")
    else:
        print("❌ FAILURE: Key rotation failed.")

if __name__ == "__main__":
    test_rotation_logic()

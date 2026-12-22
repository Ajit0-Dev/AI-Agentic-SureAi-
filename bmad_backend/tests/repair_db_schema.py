import sqlite3
import os
from pathlib import Path

DB_PATH = Path("C:/Users/admin/Desktop/SureAi/bmad_backend/src/surequoder/ide_db.sqlite")

def repair():
    if not DB_PATH.exists():
        print("Database not found.")
        return

    conn = sqlite3.connect(str(DB_PATH))
    cursor = conn.cursor()

    try:
        print("--- Repairing llm_configs schema ---")
        
        # 1. Rename old table
        cursor.execute("DROP TABLE IF EXISTS llm_configs_old")
        cursor.execute("ALTER TABLE llm_configs RENAME TO llm_configs_old")
        
        # 2. Create new table with updated UNIQUE constraint
        # (Using the new schema from database.py)
        cursor.execute('''
        CREATE TABLE llm_configs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            provider_name TEXT NOT NULL,
            api_key TEXT NOT NULL,
            model_name TEXT NOT NULL,
            base_url TEXT,
            is_default BOOLEAN DEFAULT 0,
            priority INTEGER DEFAULT 10,
            enabled BOOLEAN DEFAULT 1,
            is_exhausted BOOLEAN DEFAULT 0,
            exhausted_at TIMESTAMP,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(provider_name, model_name, api_key)
        )
        ''')
        
        # 3. Migrate data
        cursor.execute('''
        INSERT INTO llm_configs (id, provider_name, api_key, model_name, base_url, is_default, priority, enabled, is_exhausted, exhausted_at, created_at)
        SELECT id, provider_name, api_key, model_name, base_url, is_default, priority, enabled, is_exhausted, exhausted_at, created_at
        FROM llm_configs_old
        ''')
        
        # 4. Cleanup
        cursor.execute("DROP TABLE llm_configs_old")
        
        conn.commit()
        print("INFO: Schema repaired successfully.")
        
    except Exception as e:
        print(f"ERROR: Schema repair failed: {e}")
        conn.rollback()
    finally:
        conn.close()

if __name__ == "__main__":
    repair()

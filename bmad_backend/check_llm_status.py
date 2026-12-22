
import os
import sys
import json
import sqlite3
from pathlib import Path

def check_sqlite():
    print("--- SQLite (llm_configs) ---")
    db_path = os.path.join('instance', 'ide_db.sqlite')
    if not os.path.exists(db_path):
        print(f"SQLite DB not found at {db_path}")
        return
    
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='llm_configs'")
        if not cursor.fetchone():
            print("Table 'llm_configs' does not exist")
            return
            
        cursor.execute("SELECT * FROM llm_configs")
        rows = cursor.fetchall()
        if not rows:
            print("No configs in llm_configs")
            return
            
        for row in rows:
            print(dict(row))
    except Exception as e:
        print(f"Error checking SQLite: {e}")
    finally:
        conn.close()

def check_task_logs_direct():
    print("\n--- Tasks Table (Last 10) ---")
    db_path = os.path.join('instance', 'ide_db.sqlite')
    if not os.path.exists(db_path):
        return
    
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT id, status, current_agent, progress_percentage, updated_at FROM tasks ORDER BY updated_at DESC LIMIT 10")
        rows = cursor.fetchall()
        for row in rows:
            print(dict(row))
    except Exception as e:
        print(f"Error checking Tasks: {e}")
    finally:
        conn.close()

if __name__ == "__main__":
    check_sqlite()
    check_task_logs_direct()

import sqlite3
import os
from pathlib import Path
from typing import List, Dict, Optional, Any
import logging

logger = logging.getLogger(__name__)

# Make DB path absolute relative to this file
BASE_DIR = Path(__file__).resolve().parent
DB_NAME = BASE_DIR / "ide_db.sqlite"

def get_db_connection():
    """Create a database connection"""
    # Ensure directory exists just in case
    db_path = Path(DB_NAME)
    db_path.parent.mkdir(parents=True, exist_ok=True)
    
    conn = sqlite3.connect(str(db_path), timeout=30.0)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Initialize the database with the schema"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Create LLM Configs table
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS llm_configs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            provider_name TEXT NOT NULL,  -- 'gemini', 'openai', etc.
            api_key TEXT NOT NULL,
            model_name TEXT NOT NULL,
            base_url TEXT,               -- Custom API base URL
            is_default BOOLEAN DEFAULT 0,
            priority INTEGER DEFAULT 10, -- Lower number = higher priority
            enabled BOOLEAN DEFAULT 1,   -- 1 = Enabled, 0 = Disabled
            is_exhausted BOOLEAN DEFAULT 0,
            exhausted_at TIMESTAMP,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(provider_name, model_name, api_key)
        )
        ''')

        # Create MCP Servers table
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS mcp_servers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            url TEXT NOT NULL,
            type TEXT NOT NULL,
            keywords TEXT,
            context TEXT,  -- Instructions to inject when this server is selected
            is_active BOOLEAN DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        ''')
        
        # Check if base_url column exists (migration for existing DBs)
        cursor.execute("PRAGMA table_info(llm_configs)")
        columns = [info[1] for info in cursor.fetchall()]
        
        if 'base_url' not in columns:
            logger.info("⚠️ Migrating DB: Adding base_url column to llm_configs")
            cursor.execute("ALTER TABLE llm_configs ADD COLUMN base_url TEXT")

        if 'priority' not in columns:
            logger.info("⚠️ Migrating DB: Adding priority column to llm_configs")
            cursor.execute("ALTER TABLE llm_configs ADD COLUMN priority INTEGER DEFAULT 10")
            
        if 'enabled' not in columns:
            logger.info("⚠️ Migrating DB: Adding enabled column to llm_configs")
            cursor.execute("ALTER TABLE llm_configs ADD COLUMN enabled BOOLEAN DEFAULT 1")

        if 'is_exhausted' not in columns:
            logger.info("⚠️ Migrating DB: Adding is_exhausted column to llm_configs")
            cursor.execute("ALTER TABLE llm_configs ADD COLUMN is_exhausted BOOLEAN DEFAULT 0")

        if 'exhausted_at' not in columns:
            logger.info("⚠️ Migrating DB: Adding exhausted_at column to llm_configs")
            cursor.execute("ALTER TABLE llm_configs ADD COLUMN exhausted_at TIMESTAMP")

        # Check if context column exists in mcp_servers (migration)
        cursor.execute("PRAGMA table_info(mcp_servers)")
        mcp_columns = [info[1] for info in cursor.fetchall()]
        if 'context' not in mcp_columns:
            logger.info("⚠️ Migrating DB: Adding context column to mcp_servers")
            cursor.execute("ALTER TABLE mcp_servers ADD COLUMN context TEXT")

        if 'token' not in mcp_columns:
            logger.info("⚠️ Migrating DB: Adding token column to mcp_servers")
            cursor.execute("ALTER TABLE mcp_servers ADD COLUMN token TEXT")


        conn.commit()
        logger.info("✅ Database initialized successfully")
        conn.close()
    except Exception as e:
        logger.error(f"❌ Failed to initialize database: {e}")
        raise

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    init_db()

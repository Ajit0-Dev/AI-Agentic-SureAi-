import sqlite3
import os
from pathlib import Path

# Path to the database
DB_PATH = "/Users/Gaurav Kumar/Desktop/Workspace/PythonWorkspace/bmad27/bmad7.7/abhisek27jan/SureAi/bmad_backend/src/surequoder/ide_db.sqlite"

def test_token_update():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    # 1. Ensure we have a server to test with
    print("Ensuring test server exists...")
    cursor.execute("DELETE FROM mcp_servers WHERE name = 'UpdateTest'")
    cursor.execute(
        "INSERT INTO mcp_servers (name, url, type, keywords, context, token, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)",
        ('UpdateTest', 'http://test.com', 'sse', 'test', 'initial context', None, 1)
    )
    server_id = cursor.lastrowid
    conn.commit()
    print(f"Created/Reset server with ID: {server_id}")

    # 2. Simulate the update logic from MCPServerManager.update_server
    print(f"Simulating update for server {server_id} with a token...")
    data = {
        'name': 'UpdateTest',
        'url': 'http://test.com',
        'type': 'sse',
        'keywords': 'test',
        'context': 'updated context',
        'token': 'secret-token'
    }

    fields = []
    values = []
    allowed_fields = ['name', 'url', 'type', 'keywords', 'context', 'token', 'is_active']
    for field in allowed_fields:
        if field in data:
            fields.append(f"{field} = ?")
            values.append(data[field])
    
    values.append(server_id)
    query = f"UPDATE mcp_servers SET {', '.join(fields)} WHERE id = ?"
    print(f"Executing query: {query}")
    print(f"With values: {values}")
    
    cursor.execute(query, tuple(values))
    conn.commit()

    # 3. Verify
    cursor.execute("SELECT * FROM mcp_servers WHERE id = ?", (server_id,))
    row = cursor.fetchone()
    print("\nResulting row in DB:")
    print(dict(row))

    if row['token'] == 'secret-token':
        print("\n✅ Token update SUCCESSFUL in direct DB test.")
    else:
        print("\n❌ Token update FAILED in direct DB test.")

    conn.close()

if __name__ == "__main__":
    test_token_update()

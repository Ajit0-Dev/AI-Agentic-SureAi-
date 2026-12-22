import sqlite3
import os

dbs = [
    'C:/Users/admin/Desktop/SureAi/bmad_backend/volumes/app.db',
    'C:/Users/admin/Desktop/SureAi/bmad_backend/src/instance/app.db',
    'C:/Users/admin/Desktop/SureAi/bmad_backend/src/database/app.db',
    'C:/Users/admin/Desktop/SureAi/bmad_backend/instance/app.db'
]

for db in dbs:
    if os.path.exists(db):
        try:
            conn = sqlite3.connect(db)
            cursor = conn.cursor()
            cursor.execute("SELECT api_keys_json FROM app_configs LIMIT 1")
            row = cursor.fetchone()
            print(f"{db}: {'Row Found' if row else 'Empty Table'}")
            if row:
                print(f"  Content: {row[0][:50]}...")
            conn.close()
        except sqlite3.OperationalError as e:
            print(f"{db}: Table Error {e}")
        except Exception as e:
            print(f"{db}: Error {e}")
    else:
        print(f"{db}: Not Found")

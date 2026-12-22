from database import get_db_connection
import logging

# Define context here to ensure it's available
CONTEXT_IO8 = """
        AGENT WORKFLOW: IO8 MCP PROJECT BOOTSTRAP
        
        GOAL: Orchestrate project bootstrapping using native IO8 MCP Tools and manage state via JSON files.
        Directory for State: .sureai/io8_mcp/responses/
        
        STEP 1: CREATE PROJECT (Run ONCE)
        1. Run `execute_shell_command("pwd")` to get folder name.
        2. Extract folder name (e.g., "my_project_2025...").
        3. Check `.sureai/io8_mcp/responses/create_project.out` via `read_file`.
        4. IF EXISTS: Parse ID, SKIP to Step 2.
        5. IF NOT EXISTS:
           Look for a tool named `create_project` or similar in your tool list.
           Call it with: `project_name=[FOLDER_NAME], visibility="Public", backend="springboot", database="MySQL", frontend="Angular Clarity"`.
           Save the tool output (JSON) to `.sureai/io8_mcp/responses/create_project.out` using `write_file`.
        
        STEP 2: BUILD APP (Run ONCE)
        1. Read `create_project.out` -> Extract `projectResp.id`.
        2. Check `.sureai/io8_mcp/responses/build_app.out`.
        3. IF NOT EXISTS:
           Look for a tool `build_app`.
           Call it with: `projectId=[ID], majorId='1', minorId='0'`.
           Save output to `build_app.out`.
           WAIT 30 SECONDS.
           
        STEP 3: GIT PULL
        1. Read `create_project.out` -> Extract `projectResp.gitea_url`.
        2. Run `git init`.
        3. Run `git pull [GITEA_URL]` (Auth: risadmin_prod/adminprod1234).
        4. Retry on failure.
        
        STEP 4: WIREFRAME
        1. Extract `backendResp.id` and `moduleResp.id`.
        2. Look for `create_wireframe` tool.
        3. Call it with constructed JSON for the wireframe (Package: com.app.[name]).
        4. Save output to `create_wireframe.out`.
        5. Use valid JSON for all `create_wireframe` arguments.
        
        Start execution.
"""

def patch():
    print("Patching IO8 Context...")
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE mcp_servers SET context = ? WHERE name = 'io8'", (CONTEXT_IO8,))
    conn.commit()
    print(f"Updated {cursor.rowcount} rows.")
    conn.close()

if __name__ == "__main__":
    patch()

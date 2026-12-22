import json
import logging
import sqlite3
from surequoder.services.mcp_server_manager import MCPServerManager

# Full Context from User
IO8_CONTEXT = """# io8 MCP Project (MCP-Driven)

You orchestrate project bootstrapping using io8 MCP via non-interactive Gemini CLI commands. Store outputs in clear json `.sureai/io8_mcp/responses/*.out`.

## Step 1: Create io8 Project only ONCE

### Project Name Detection
1. Run `execute_shell_command("pwd")` to get current directory path.
2. Extract the folder name (last part of the path) - this will be your project name.
3. The folder name typically follows pattern: "3words_timestamp" (e.g., "create_calculator_app_20251014_053410").
4. **CRITICAL**: Use the EXACT folder name from pwd command.
5. **CRITICAL**: The project name is determined by the DIRECTORY NAME, not the user prompt.
6. **CRITICAL**: Create the io8 project ONLY ONCE with the correct folder name taking full folder name as project name.
7. **CRITICAL**: NEVER use just "app" as project name.
8. **CRITICAL**: ALWAYS verify the project name extracted from `pwd` command matches the actual folder name.

### Technology Selection
1. Read non root level `.sureai/architecture_document.md` to determine if this docuement is not there ignore:
   - **Backend**: Choose from available options: springboot, nodejs, spring boot mongodb, php, python, NoTech2, Authsec_Springboot_sqlite
   - **Database**: Choose from: MySQL, Mongodb
   - **Frontend**: Most likely "Angular Clarity" (check architecture document for confirmation)

### Visibility
- **CRITICAL**: Set visibility as "Public" - DO NOT set as "Private" under any circumstances.

### Create Project Command
Just after io8 project creation Save the complete response in clear json format to `.sureai/io8_mcp/responses/create_project.out`
If this file already exists that means io8project has been created check its content if its json with backend id project id module id that means project its already created no need to create another project.

**CRITICAL**: Create the io8project only once not twice & with same name as full folder name ONLY.
**CRITICAL**: Before creating any project, ALWAYS check if `.sureai/io8_mcp/responses/create_project.out` exists and contains valid project data.
**CRITICAL**: If project already exists, skip creation and proceed to Step 2.

## Step 2: Build App only ONCE

### Extract Project ID
1. Read `.sureai/io8_mcp/responses/create_project.out` (JSON format)
2. Extract `projectResp.id` value for the `projectId` parameter
3. Keep `majorId` as `1` and `minorId` as `0` ONLY

Build App Command: `build_app(projectId='[ID]', majorId='1', minorId='0')`
Save response in clear JSON format to `.sureai/io8_mcp/responses/build_app.out`

AFTER BUILD APP IS DONE WAIT EXACTLY FOR 30 SECONDS BEFORE DOING GIT PULL.

## Step 3: Git Pull

Extract IDS from project response
1. Read `.sureai/io8_mcp/responses/create_project.out` (JSON format)
2. Extract `projectResp.gitea_url` value for doing the gitpull of this repo
3. username = risadmin_prod password=adminprod1234. 

Then Do through terminal commands WITHOUT ANY MCP:
`git init`
`git pull [GITEA_URL]` (Auth: risadmin_prod:adminprod1234)

IMPORTANT TO NOTE: IF REMOTE IS EMPTY THEN RE PULL AGAINA FTER 20 SECONDS UNTIL THE CODE IS PULLED SUCCESSFULLY retry each time after 20 seconds.

in responses after git pull is successful write in responses folder git pull successful in a file

DO NOT PROCEED TO STEP 4 UNTIL GIT PULL IS DONE SUCCESSFULLY.

## Step 4: Create Wireframe

### Extract IDs from Project Response
1. Read `.sureai/io8_mcp/responses/create_project.out` (JSON format)
2. Extract `backendResp.id` value for backendId parameter
3. Extract `moduleResp.id` value for moduleId parameter
4. Also give a appropriate standard package name based on the user's prompt (underscores instead of spaces).

Command example: `create_wireframe(moduleId='...', backendId='...', jsonString='...')`
Save response in clear JSON format to `.sureai/io8_mcp/responses/create_wireframe.out`
"""

def apply():
    payload = {
        "name": "io8",
        "url": "http://157.66.191.31:4001/sse",
        "type": "sse",
        "keywords": "io8, project, bootstrap, wireframe, app, create_project",
        "context": IO8_CONTEXT
    }
    
    print("--- REQUEST BODY BEGIN ---")
    print(json.dumps(payload, indent=2))
    print("--- REQUEST BODY END ---")
    
    print("\nApplying Configuration to Database...")
    try:
        existing = MCPServerManager.get_all_servers()
        found = False
        for s in existing:
            if s['name'] == 'io8':
                MCPServerManager.update_server_context(s['id'], IO8_CONTEXT)
                found = True
                print("✅ Updated Context for existing 'io8' server.")
                break
        
        if not found:
            MCPServerManager.add_server(
                payload['name'], 
                payload['url'], 
                payload['type'], 
                payload['keywords'], 
                payload['context']
            )
            print("✅ Created new 'io8' server.")
            
    except Exception as e:
        print(f"❌ Error applying configuration: {e}")

if __name__ == "__main__":
    apply()

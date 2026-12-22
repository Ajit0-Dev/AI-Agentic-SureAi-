"""
Script to add complete prompt logging to master_workflow.py
"""

file_path = "src/workflows/master_workflow.py"

# Read the file
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Find the location to insert (after agent_input = self._prepare_agent_input...)
import re

# Pattern to find the location
pattern = r"(                    agent_input = self\._prepare_agent_input\(user_prompt, context, agent_prompt, agent_name\)\r?\n)(\s+# Explicitly log presence of memory blocks)"

# Replacement with new logging code
logging_code = r'''\1                    
                    # Log the complete agent input being sent to CLI
                    try:
                        agent_instructions = self.agent_manager.get_agent_instructions(agent_name)
                        self._handle_cli_log("DEBUG", f"📋 Complete Agent Input for {agent_name}:")
                        self._handle_cli_log("DEBUG", f"=" * 80)
                        self._handle_cli_log("DEBUG", f"AGENT PROMPT:\\n{agent_prompt[:500]}...")
                        self._handle_cli_log("DEBUG", f"\\nAGENT INSTRUCTIONS:\\n{agent_instructions}")
                        self._handle_cli_log("DEBUG", f"\\nUSER PROMPT:\\n{user_prompt}")
                        self._handle_cli_log("DEBUG", f"\\nFULL INPUT LENGTH: {len(agent_input)} characters")
                        self._handle_cli_log("DEBUG", f"=" * 80)
                    except Exception as log_err:
                        self._handle_cli_log("WARNING", f"Could not log complete agent input: {log_err}")
                    
\2'''

# Perform the replacement
new_content = re.sub(pattern, logging_code, content)

# Check if replacement was made
if new_content == content:
    print("❌ Pattern not found - no changes made")
else:
    # Write back
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(new_content)
    print("✅ Successfully added complete prompt logging to master_workflow.py")

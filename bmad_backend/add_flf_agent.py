"""
Script to add flf_code_gen agent to agent_manager.py
"""
import re

agent_manager_path = "src/agents/agent_manager.py"

# Read the file
with open(agent_manager_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Define the new agent entry
new_agent_entry = '''                "flf_code_gen": {
                    "display_name": "FLF Code Generator Agent",
                    "description": "Generates code snippets for specialized data types (toggle, URL, decimal, percentage, reCAPTCHA, document sequence) in JSON format",
                    "file": "flf_code_gen.chatmode.md"
                },
'''

# Find the location to insert (after flf-save and before io8subagent)
pattern = r'(                "flf-save": \{[^}]+\},\n)(                "io8subagent":)'

# Replace with the new agent added
replacement = r'\1' + new_agent_entry + r'\2'

# Perform the replacement
new_content = re.sub(pattern, replacement, content)

# Write back
with open(agent_manager_path, 'w', encoding='utf-8') as f:
    f.write(new_content)

print("✅ Successfully added flf_code_gen agent to agent_manager.py")

"""
Script to add flf_code_gen instructions to agent_manager.py
"""

file_path = "src/agents/agent_manager.py"

# Read the file
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Define the new instructions entry
new_instructions = '''            'flf_code_gen': """CRITICAL: You MUST execute actual terminal commands to complete this task.

STEP 1 - Clone Repository:
Execute: git clone <repository_url> <project_name>
Then: cd <project_name>

STEP 2 - Analyze Project:
- Run commands to explore the project structure (ls, tree, cat package.json, etc.)
- Identify the technology stack and UI framework
- Analyze component files to understand patterns

STEP 3 - Generate Code Snippets:
- For each specialized data type (toggle, URL, decimal, percentage, recaptcha, documentsequence)
- Generate addForm, editForm, and gridView code snippets
- Follow the framework-specific patterns from your knowledge base

STEP 4 - Save Output:
Execute: mkdir -p .sureai
Create the file .sureai/flf-code-gen.json with the generated JSON output
Format: Array of objects with {techStack, javacode, operation_type, fieldtype}

IMPORTANT: 
- Use actual terminal commands (git clone, mkdir, echo, cat, etc.)
- Do NOT just describe what to do - EXECUTE the commands
- Verify each step completed successfully before proceeding
- The final output MUST be saved to .sureai/flf-code-gen.json file""",
'''

# Find the location to insert (after flf-save and before 'default')
import re
pattern = r"(            'flf-save': \"\"\"[^\"]+\"\"\",\n)(            'default':)"

# Replace with the new instructions added
replacement = r'\1' + new_instructions + r'\2'

# Perform the replacement
new_content = re.sub(pattern, replacement, content, flags=re.DOTALL)

# Write back
with open(file_path, 'w', encoding='utf-8') as f:
    f.write(new_content)

print("✅ Successfully added flf_code_gen instructions to agent_manager.py")

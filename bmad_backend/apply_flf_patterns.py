"""
Script to apply working FLF implementation patterns from saksham-projects to current codebase
This fixes both flf-save and flf_code_gen agents
"""

import re

file_path = "src/workflows/master_workflow.py"

# Read the file
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add FLF agent special handling in _prepare_agent_input method
# Find the location after "def _prepare_agent_input" and before "# Build context from previous agents"
pattern1 = r"(def _prepare_agent_input\(self, user_prompt: str, context: Dict\[str, Any\], \s+agent_prompt: str, agent_name: str\) -\u003e str:.*?Returns:\s+Formatted input string for the agent\s+\"\"\")\s+(# Build context from previous agents)"

replacement1 = r'''\1
        
        # Special handling for FLF agents to ensure proper context
        if agent_name in ["flf-save", "flf_code_gen"]:
            logger.info(f"Preparing input for FLF agent '{agent_name}' with user prompt: {user_prompt[:200]}...")
            
            # Ensure the user prompt contains the necessary information for FLF workflow
            # The frontend should have already formatted this properly
            
            # Add explicit instructions for FLF agent if not already present
            if "clone the repository" not in user_prompt.lower() and "analyze" not in user_prompt.lower():
                # This might be a direct prompt, add context
                user_prompt = f"{user_prompt}\\n\\nPlease follow the instructions in your agent prompt."
        
        \2'''

# 2. Add FLF agents to doc_references dictionary
pattern2 = r"(doc_references = \{[^}]+)'tester': \['.sureai/architecture_document\.md', 'backend/', 'frontend/'\](\s+\})"

replacement2 = r'''\1'tester': ['.sureai/architecture_document.md', 'backend/', 'frontend/'],
                    # FLF agents no longer need context files as they're included directly in the prompt
                    'flf-save': [],
                    'flf_code_gen': []\2'''

# 3. Add complete prompt logging for FLF agents at the end of _prepare_agent_input
pattern3 = r"(# Log the complete prompt for debugging\s+logger\.info\(f\"📝 Complete prompt for \{agent_name\} \(length: \{len\(final_input\)\} characters\)\"\))\s+(return final_input)"

replacement3 = r'''\1
        if agent_name in ["flf-save", "flf_code_gen"]:
            # For FLF agents, log the full prompt for debugging
            logger.info(f"📝 FLF Agent Complete Prompt:\\n{final_input}")
        else:
            # For other agents, log first 2000 characters
            logger.info(f"📝 Prompt preview: {final_input[:2000]}{'...' if len(final_input) > 2000 else ''}")
        
        \2'''

# Apply all replacements
new_content = re.sub(pattern1, replacement1, content, flags=re.DOTALL)
new_content = re.sub(pattern2, replacement2, new_content)
new_content = re.sub(pattern3, replacement3, new_content)

# Check if any replacements were made
if new_content == content:
    print("❌ No changes made - patterns not found")
    print("This might mean the file structure is different than expected")
else:
    # Write back
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(new_content)
    print("✅ Successfully applied FLF implementation patterns to master_workflow.py")
    print("   - Added special FLF agent handling")
    print("   - Added FLF agents to doc_references")
    print("   - Added complete prompt logging for FLF agents")

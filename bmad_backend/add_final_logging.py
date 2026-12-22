"""
Script to add complete prompt logging at the end of _prepare_agent_input
"""

file_path = "src/workflows/master_workflow.py"

# Read the file
with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Find the line with "return "\n".join([s for s in input_sections if s])"
# and add logging before it
modified = False
for i, line in enumerate(lines):
    if 'return "\\n".join([s for s in input_sections if s])' in line and not modified:
        # Insert logging code before the return statement
        indent = '        '  # 8 spaces
        logging_code = [
            f'{indent}final_input = "\\n".join([s for s in input_sections if s])\n',
            f'{indent}\n',
            f'{indent}# Log the complete prompt for debugging\n',
            f'{indent}logger.info(f"📝 Complete prompt for {{agent_name}} (length: {{len(final_input)}} characters)")\n',
            f'{indent}if agent_name in ["flf-save", "flf_code_gen"]:\n',
            f'{indent}    # For FLF agents, log the full prompt for debugging\n',
            f'{indent}    logger.info(f"📝 FLF Agent Complete Prompt:\\n{{final_input}}")\n',
            f'{indent}else:\n',
            f'{indent}    # For other agents, log first 2000 characters\n',
            f'{indent}    logger.info(f"📝 Prompt preview: {{final_input[:2000]}}{{\'...\' if len(final_input) > 2000 else \'\'}}")\n',
            f'{indent}\n',
            f'{indent}return final_input\n'
        ]
        
        # Replace the return line with logging code + return
        lines[i] = ''.join(logging_code)
        modified = True
        break

if modified:
    # Write back
    with open(file_path, 'w', encoding='utf-8') as f:
        f.writelines(lines)
    print("✅ Successfully added complete prompt logging to _prepare_agent_input")
else:
    print("❌ Could not find the return statement to modify")

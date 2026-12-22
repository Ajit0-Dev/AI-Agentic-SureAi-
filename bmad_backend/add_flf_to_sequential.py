"""
Script to add FLF agents to SequentialDocumentBuilder document_templates
"""

file_path = "src/core/sequential_document_builder.py"

# Read the file
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Find the closing brace of document_templates dictionary
# We'll add the FLF agents just before the closing brace
import re

# Pattern to find the last entry before the closing brace of document_templates
pattern = r"('deep_research': \{[^}]+\})\s+(\})\s+(def _log_prompt_to_gemini)"

# Replacement with FLF agents added
replacement = r"""\1,
            'flf-save': {
                'input_files': [],
                'output_files': ['.sureai/flf-json.txt'],
                'executor': self._execute_flf_phase
            },
            'flf_code_gen': {
                'input_files': [],
                'output_files': ['.sureai/flf-code-gen.json'],
                'executor': self._execute_flf_phase
            }
        \2
    
    \3"""

# Apply the replacement
new_content = re.sub(pattern, replacement, content, flags=re.DOTALL)

if new_content == content:
    print("❌ Could not find the pattern to add FLF agents")
else:
    # Write back
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(new_content)
    print("✅ Successfully added FLF agents to document_templates")

# Now add the executor function at the end of the class
# Find a good place to add it - after the last executor function
executor_function = '''
    def _execute_flf_phase(self, task_id: str, agent_output: str, project_dir: str, previous_docs: Dict[str, str], agent_prompt: str = "") -> Dict[str, Any]:
        """Execute FLF phase - let Gemini CLI handle all operations"""
        try:
            logger.info(f"Executing FLF phase for task {task_id}")
            
            # Get CLI client
            cli_client = self._get_cli_client(task_id, 'flf_code_gen')
            
            # Prepare the complete prompt
            complete_prompt = f"""{agent_prompt}

USER PROMPT:
{agent_output}

INSTRUCTIONS:
Execute all commands as specified in your agent instructions.
Follow the step-by-step process to complete the task.
"""
            
            # Log the prompt
            self._log_prompt_to_gemini('flf_phase', complete_prompt, agent_prompt, previous_docs)
            
            # Execute via CLI - this will handle all the git operations and file creation
            response = cli_client.generate_single_response(complete_prompt, working_dir=project_dir, agent_name='flf_code_gen')
            
            logger.info(f"FLF phase completed successfully")
            
            return {
                'status': 'success',
                'message': 'FLF phase executed successfully',
                'files_created': []
            }
            
        except Exception as e:
            logger.error(f"FLF phase failed: {e}")
            return {
                'status': 'failed',
                'error': str(e)
            }
'''

# Find the last method in the class (before the end of the class)
# We'll add our new method before the class ends
with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Find the line with the last method definition
# We'll insert our new method after the last existing method
inserted = False
for i in range(len(lines) - 1, -1, -1):
    # Look for a method definition that's not __init__
    if re.match(r'^\s{4}def _execute_.*_phase\(self,', lines[i]):
        # Find the end of this method (next method or end of class)
        for j in range(i + 1, len(lines)):
            # Check if we've reached the next method or end of class
            if re.match(r'^\s{4}def ', lines[j]) or re.match(r'^class ', lines[j]) or j == len(lines) - 1:
                # Insert our new method before this line
                lines.insert(j, executor_function + '\n')
                inserted = True
                break
        if inserted:
            break

if inserted:
    with open(file_path, 'w', encoding='utf-8') as f:
        f.writelines(lines)
    print("✅ Successfully added _execute_flf_phase method")
else:
    print("❌ Could not find location to add _execute_flf_phase method")

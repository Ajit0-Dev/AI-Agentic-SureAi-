"""
Simple script to verify the io8subagent prompt file structure
"""

def verify_prompt_structure():
    """Verify that the io8subagent prompt file has the correct structure"""
    prompt_path = '../agents/io8subagent.chatmode.md'
    
    try:
        with open(prompt_path, 'r', encoding='utf-8') as f:
            content = f.read()
        
        print("io8subagent Prompt File Analysis")
        print("=" * 40)
        
        # Check for key sections
        if 'Subtask User Prompt:' in content:
            print("✓ Subtask User Prompt section found")
        else:
            print("✗ Subtask User Prompt section missing")
        
        # Check for placeholder
        if '{subtask_description}' in content:
            print("✓ Subtask description placeholder found")
        else:
            print("✗ Subtask description placeholder missing")
        
        # Check for task tracking instructions
        if 'Mark Completed Items:' in content:
            print("✓ Task completion instructions found")
        else:
            print("✗ Task completion instructions missing")
        
        # Check for task list reference
        if 'tasks_list.md' in content:
            print("✓ tasks_list.md reference found")
        else:
            print("✗ tasks_list.md reference missing")
            
        print("\nFirst 500 characters of file:")
        print(content[:500])
        
    except Exception as e:
        print(f"Error reading prompt file: {e}")

if __name__ == "__main__":
    verify_prompt_structure()
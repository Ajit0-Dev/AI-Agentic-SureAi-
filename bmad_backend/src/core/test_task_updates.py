"""
Test script to verify task list updates
"""

import re

def test_task_updates():
    """Test that task list updates work correctly"""
    tasks_path = '../../../.sureai/tasks_list.md'
    
    try:
        # Read the tasks file
        with open(tasks_path, 'r', encoding='utf-8') as f:
            content = f.read()
        
        print("Testing task list updates...")
        print(f"Tasks file size: {len(content)} characters")
        
        # Look for pending tasks
        pending_tasks = re.findall(r'- \[ \] (.+)', content)
        completed_tasks = re.findall(r'- \[x\] (.+)', content)
        
        print(f"Pending tasks found: {len(pending_tasks)}")
        print(f"Completed tasks found: {len(completed_tasks)}")
        
        if pending_tasks:
            print("First few pending tasks:")
            for i, task in enumerate(pending_tasks[:3]):
                print(f"  {i+1}. {task}")
        
        # Check for "Currently Working On" section
        if 'Currently Working On' in content:
            print("✓ Currently Working On section found")
            # Extract the current task
            match = re.search(r'\*\*Currently Working On:\*\*\s*(.+)', content)
            if match:
                current_task = match.group(1).strip()
                print(f"  Current task: {current_task}")
        else:
            print("✗ Currently Working On section missing")
            
        # Check for task structure
        main_tasks = re.findall(r'## Task \d+:', content)
        subtask_groups = re.findall(r'### \d+\.\d+', content)
        
        print(f"Main tasks found: {len(main_tasks)}")
        print(f"Subtask groups found: {len(subtask_groups)}")
        
    except Exception as e:
        print(f"Error testing task updates: {e}")

if __name__ == "__main__":
    test_task_updates()
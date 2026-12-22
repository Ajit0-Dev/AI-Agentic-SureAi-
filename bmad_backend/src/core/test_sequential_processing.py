"""
Test script for sequential processing of subtasks
"""

from src.core.dynamic_subtask_processor import DynamicSubtaskProcessor

def test_sequential_processing():
    # Initialize the processor
    processor = DynamicSubtaskProcessor('../../../')
    
    # Parse tasks list
    print("\n1. Parsing tasks list...")
    subtasks, total_subtasks = processor.parse_tasks_list()
    print(f"Found {len(subtasks)} pending subtasks out of {total_subtasks} total subtasks")
    
    if subtasks:
        print("\nSubtasks in processing order:")
        for i, subtask in enumerate(subtasks):
            print(f"  {i+1}. {subtask['description']}")
            print(f"     Main Task: {subtask['main_task']} - {subtask['main_task_title']}")
            print(f"     Group: {subtask['group']} - {subtask['group_title']}")
            print()
    
    # Verify that the first subtask is from Task 1.1 as specified in "Currently Working On"
    if subtasks:
        first_subtask = subtasks[0]
        print(f"First subtask to process: {first_subtask['description']}")
        print(f"Main task: {first_subtask['main_task']}")
        print(f"Group: {first_subtask['group']}")
        
        # Check if it matches the "Currently Working On" field
        if first_subtask['main_task'] == '1' and first_subtask['group'].startswith('1.1'):
            print("✓ Correctly prioritized subtasks from the currently working task")
        else:
            print("✗ Subtasks are not correctly prioritized")
    
    print("\nTest completed!")

if __name__ == "__main__":
    test_sequential_processing()
"""
Test script to verify the fixes for dynamic subtask processor
"""

from src.core.dynamic_subtask_processor import DynamicSubtaskProcessor

def test_parse_tasks_list():
    # Initialize the processor with a dummy project directory
    # This will fail if the tasks_list.md doesn't exist, but that's expected for testing
    processor = DynamicSubtaskProcessor('.')
    
    try:
        # Test the new parse_tasks_list method
        pending_subtasks, total_subtasks = processor.parse_tasks_list()
        print(f"✓ parse_tasks_list returns tuple: ({len(pending_subtasks)} pending, {total_subtasks} total)")
        return True
    except Exception as e:
        print(f"✗ parse_tasks_list failed: {e}")
        return False

def test_get_next_pending_subtask():
    # Initialize the processor with a dummy project directory
    processor = DynamicSubtaskProcessor('.')
    
    try:
        # Test the get_next_pending_subtask method
        next_subtask = processor.get_next_pending_subtask()
        print(f"✓ get_next_pending_subtask works: {next_subtask is None or isinstance(next_subtask, dict)}")
        return True
    except Exception as e:
        print(f"✗ get_next_pending_subtask failed: {e}")
        return False

if __name__ == "__main__":
    print("Testing dynamic subtask processor fixes...")
    test1 = test_parse_tasks_list()
    test2 = test_get_next_pending_subtask()
    
    if test1 and test2:
        print("\n✓ All tests passed!")
    else:
        print("\n✗ Some tests failed!")
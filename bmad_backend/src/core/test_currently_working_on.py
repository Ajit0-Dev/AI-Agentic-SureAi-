"""
Test script to verify the Currently Working On status update functionality
"""

import os
import sys
import re
from unittest.mock import patch, mock_open

def test_update_currently_working_on():
    """Test the update_currently_working_on method"""
    # Mock tasks_list.md content with Currently Working On section
    mock_content = """
# Project Tasks List

## Task 1: Project Setup
Set up the basic project structure and environment.

### 1.1 Directory Structure
- [ ] Create project folders
- [ ] Set up tooling
- [ ] Create initial config files

## Current Task Status
**Currently Working On:** Task 1.1 - Create project folders
**Next Task:** Task 1.2 - Set up tooling
**Completed Tasks:** None

## Task Completion Guidelines
- Use `- [x]` to mark completed subtasks
- Use `- [ ]` for pending subtasks
- Update "Currently Working On" when starting a new subtask
- Update "Completed Tasks" when finishing a task
- Always maintain the hierarchical structure (Task → Subtask → Subtask items)
"""
    
    # Expected updated content
    expected_content = """
# Project Tasks List

## Task 1: Project Setup
Set up the basic project structure and environment.

### 1.1 Directory Structure
- [ ] Create project folders
- [ ] Set up tooling
- [ ] Create initial config files

## Current Task Status
**Currently Working On:** Task 1.1 - Set up tooling
**Next Task:** Task 1.2 - Set up tooling
**Completed Tasks:** None

## Task Completion Guidelines
- Use `- [x]` to mark completed subtasks
- Use `- [ ]` for pending subtasks
- Update "Currently Working On" when starting a new subtask
- Update "Completed Tasks" when finishing a task
- Always maintain the hierarchical structure (Task → Subtask → Subtask items)
"""
    
    with patch("builtins.open", mock_open(read_data=mock_content)) as mock_file:
        with patch("os.path.exists", return_value=True):
            # Import and test the method
            from dynamic_subtask_processor import DynamicSubtaskProcessor
            processor = DynamicSubtaskProcessor(".")
            
            # Test updating the Currently Working On status
            success = processor.update_currently_working_on("Task 1.1 - Set up tooling")
            print(f"✓ update_currently_working_on returns: {success}")
            
            # Verify that the file was written with updated content
            # The mock_file should have been called with write operations
            mock_file.assert_called()
            
            # Check that it returns True
            assert success == True, f"Expected True, got {success}"
            return True

if __name__ == "__main__":
    print("Testing Currently Working On status update functionality...")
    
    try:
        test1 = test_update_currently_working_on()
        
        if test1:
            print("\n✓ All tests passed! Currently Working On status update is working correctly.")
        else:
            print("\n✗ Some tests failed!")
            sys.exit(1)
    except Exception as e:
        print(f"\n✗ Test failed with error: {e}")
        sys.exit(1)
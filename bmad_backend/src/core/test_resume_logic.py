"""
Test script to verify the resume logic based on Currently Working On status
"""

import os
import sys
import re
from unittest.mock import patch, mock_open

def test_get_resume_start_index():
    """Test the _get_resume_start_index method"""
    # Mock tasks_list.md content with Currently Working On section
    mock_content = """
# Project Tasks List

## Task 1: Project Setup
Set up the basic project structure and environment.

### 1.1 Directory Structure
- [x] Create project folders
- [x] Set up tooling
- [ ] Create initial config files

### 1.2 Dependencies
- [x] Install required packages (backend/frontend)
- [ ] Create/update configuration files

## Task 2: Backend Implementation
Implement the backend API and database integration.

### 2.1 API Endpoints
- [x] Create task management endpoints
- [ ] Implement CRUD operations
- [ ] Add validation and error handling

## Current Task Status
**Currently Working On:** Task 2.1 - Implement CRUD operations

"""
    
    with patch("builtins.open", mock_open(read_data=mock_content)):
        with patch("os.path.exists", return_value=True):
            # Mock the DynamicSubtaskProcessor to return specific pending subtasks
            with patch("src.core.dynamic_subtask_processor.DynamicSubtaskProcessor") as mock_processor_class:
                mock_processor = mock_processor_class.return_value
                mock_processor.parse_tasks_list.return_value = (
                    [
                        {
                            'main_task': '1',
                            'main_task_title': 'Project Setup',
                            'group': '1.2',
                            'group_title': 'Dependencies',
                            'description': 'Create/update configuration files',
                            'line_number': 24
                        },
                        {
                            'main_task': '2',
                            'main_task_title': 'Backend Implementation',
                            'group': '2.1',
                            'group_title': 'API Endpoints',
                            'description': 'Implement CRUD operations',
                            'line_number': 30
                        },
                        {
                            'main_task': '2',
                            'main_task_title': 'Backend Implementation',
                            'group': '2.1',
                            'group_title': 'API Endpoints',
                            'description': 'Add validation and error handling',
                            'line_number': 31
                        }
                    ],
                    10  # total_subtasks
                )
                
                # Import and test the method
                from sequential_document_builder import SequentialDocumentBuilder
                builder = SequentialDocumentBuilder()
                
                # Mock the project_dir parameter
                start_index = builder._get_resume_start_index(".")
                print(f"✓ _get_resume_start_index returns: {start_index}")
                
                # Should return 1 since "Implement CRUD operations" is the second pending subtask (index 1)
                assert start_index == 1, f"Expected start_index 1, got {start_index}"
                return True

def test_get_resume_start_index_no_currently_working():
    """Test the _get_resume_start_index method when no Currently Working On section"""
    # Mock tasks_list.md content without Currently Working On section
    mock_content = """
# Project Tasks List

## Task 1: Project Setup
Set up the basic project structure and environment.

### 1.1 Directory Structure
- [x] Create project folders
- [x] Set up tooling
- [ ] Create initial config files

## Current Task Status
**Currently Working On:** All tasks complete

"""
    
    with patch("builtins.open", mock_open(read_data=mock_content)):
        with patch("os.path.exists", return_value=True):
            # Mock the DynamicSubtaskProcessor to return specific pending subtasks
            with patch("src.core.dynamic_subtask_processor.DynamicSubtaskProcessor") as mock_processor_class:
                mock_processor = mock_processor_class.return_value
                mock_processor.parse_tasks_list.return_value = (
                    [
                        {
                            'main_task': '1',
                            'main_task_title': 'Project Setup',
                            'group': '1.1',
                            'group_title': 'Directory Structure',
                            'description': 'Create initial config files',
                            'line_number': 24
                        }
                    ],
                    5  # total_subtasks
                )
                
                # Import and test the method
                from sequential_document_builder import SequentialDocumentBuilder
                builder = SequentialDocumentBuilder()
                
                # Mock the project_dir parameter
                start_index = builder._get_resume_start_index(".")
                print(f"✓ _get_resume_start_index with 'All tasks complete' returns: {start_index}")
                
                # Should return 0 since all tasks are complete
                assert start_index == 0, f"Expected start_index 0, got {start_index}"
                return True

if __name__ == "__main__":
    print("Testing resume logic based on Currently Working On status...")
    
    try:
        test1 = test_get_resume_start_index()
        test2 = test_get_resume_start_index_no_currently_working()
        
        if test1 and test2:
            print("\n✓ All tests passed! Resume logic is working correctly.")
        else:
            print("\n✗ Some tests failed!")
            sys.exit(1)
    except Exception as e:
        print(f"\n✗ Test failed with error: {e}")
        sys.exit(1)
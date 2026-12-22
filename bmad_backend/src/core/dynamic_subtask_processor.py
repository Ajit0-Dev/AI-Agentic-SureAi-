"""
Dynamic Subtask Processor for io8subagent

This module handles the dynamic processing of subtasks from tasks_list.md,
inserting them one by one into the io8subagent prompt and executing them.
"""

import os
import re
import logging
from typing import List, Dict, Any, Optional
from src.utils.logger import get_logger

logger = get_logger(__name__)

class DynamicSubtaskProcessor:
    """Processes subtasks dynamically from tasks_list.md for io8subagent"""
    
    def __init__(self, project_dir: str):
        self.project_dir = project_dir
        self.tasks_file_path = os.path.join(project_dir, ".sureai", "tasks_list.md")
    
    def parse_tasks_list(self) -> tuple[List[Dict[str, Any]], int]:
        """
        Parse the tasks_list.md file and extract all subtasks in sequential order.
        
        Returns:
            Tuple of (pending_subtasks, total_subtasks)
        """
        if not os.path.exists(self.tasks_file_path):
            logger.error(f"Tasks file not found: {self.tasks_file_path}")
            return ([], 0)
        
        try:
            with open(self.tasks_file_path, 'r', encoding='utf-8') as f:
                content = f.read()
            
            # Parse all main tasks and their subtasks
            all_main_tasks = []
            current_main_task = None
            current_subtask_group = None
            
            lines = content.split('\n')
            for i, line in enumerate(lines):
                line = line.rstrip()
                
                # Check for main task headers
                main_task_match = re.match(r"^## Task (\w+):\s*(.+?)(?:\s*—\s*TEST:\s*(PASS|FAIL))?$", line)
                if main_task_match:
                    # Save previous main task if exists
                    if current_main_task:
                        all_main_tasks.append(current_main_task)
                    
                    task_num = main_task_match.group(1)
                    task_title = main_task_match.group(2).strip()
                    test_status = main_task_match.group(3)
                    
                    current_main_task = {
                        'number': task_num,
                        'title': task_title,
                        'test_status': test_status,
                        'description': '',
                        'subtasks': []
                    }
                    continue
                
                # Collect main task description (lines before subtasks)
                if current_main_task and not line.startswith('###') and not line.startswith('- ['):
                    if line.strip() and not line.startswith('##'):
                        current_main_task['description'] += line + '\n'
                    continue
                
                # Check for subtask group headers
                subtask_group_match = re.match(r"^### (\d+\.\d+) (.+)$", line)
                if subtask_group_match:
                    group_num = subtask_group_match.group(1)
                    group_title = subtask_group_match.group(2).strip()
                    current_subtask_group = {
                        'number': group_num,
                        'title': group_title,
                        'items': []
                    }
                    if current_main_task:
                        current_main_task['subtasks'].append(current_subtask_group)
                    continue
                
                # Check for subtask items
                subtask_item_match = re.match(r"^- \[([ xz])\]\s*(.+)$", line)
                if subtask_item_match:
                    status = subtask_item_match.group(1)  # ' ', 'x', or 'z'
                    description = subtask_item_match.group(2).strip()
                    
                    subtask_item = {
                        'status': status,
                        'description': description,
                        'line_number': i + 1
                    }
                    
                    if current_subtask_group:
                        current_subtask_group['items'].append(subtask_item)
                    elif current_main_task:
                        # Handle subtasks directly under main task (no group)
                        if not current_main_task['subtasks']:
                            current_main_task['subtasks'].append({
                                'number': f"{current_main_task['number']}.1",
                                'title': 'Subtasks',
                                'items': []
                            })
                        current_main_task['subtasks'][-1]['items'].append(subtask_item)
            
            # Don't forget to add the last main task
            if current_main_task:
                all_main_tasks.append(current_main_task)
            
            # Determine the currently working task from the status section
            currently_working_on = None
            for line in content.split('\n'):
                if line.strip().startswith('**Currently Working On:**'):
                    match = re.search(r'\*\*Currently Working On:\*\*\s*(.+)', line)
                    if match:
                        currently_working_on = match.group(1).strip()
                        # Remove markdown formatting
                        currently_working_on = re.sub(r'\*\*', '', currently_working_on).strip()
                        break
            
            # Flatten the structure to get all pending subtasks in the correct sequential order
            pending_subtasks = []
            total_subtasks = 0  # Track total subtasks
            completed_subtasks = 0  # Track completed subtasks
            
            # Count total subtasks and completed subtasks first
            for main_task in all_main_tasks:
                for subtask_group in main_task['subtasks']:
                    for item in subtask_group['items']:
                        total_subtasks += 1
                        if item['status'] == 'x':  # Completed subtask
                            completed_subtasks += 1
            
            # If there's a currently working task, prioritize subtasks from that task
            if currently_working_on and currently_working_on.lower() not in ["all tasks complete", "complete", "finished", "done", "none"]:
                # Parse the currently working task to find the main task and subtask group
                # Format is usually "Task X.X - Description" or "Task X - Description"
                task_match = re.match(r"Task\s+(\d+(?:\.\d+)?)(?:\s*-\s*(.+))?$", currently_working_on, re.IGNORECASE)
                if task_match:
                    target_task = task_match.group(1)
                    
                    # First add pending subtasks from the currently working task
                    for main_task in all_main_tasks:
                        if main_task['number'] == target_task:
                            for subtask_group in main_task['subtasks']:
                                for item in subtask_group['items']:
                                    if item['status'] == ' ':  # Pending subtask
                                        pending_subtasks.append({
                                            'main_task': main_task['number'],
                                            'main_task_title': main_task['title'],
                                            'group': subtask_group['number'],
                                            'group_title': subtask_group['title'],
                                            'description': item['description'],
                                            'line_number': item['line_number']
                                        })
                    
                    # Then add pending subtasks from other tasks
                    for main_task in all_main_tasks:
                        if main_task['number'] != target_task:
                            for subtask_group in main_task['subtasks']:
                                for item in subtask_group['items']:
                                    if item['status'] == ' ':  # Pending subtask
                                        pending_subtasks.append({
                                            'main_task': main_task['number'],
                                            'main_task_title': main_task['title'],
                                            'group': subtask_group['number'],
                                            'group_title': subtask_group['title'],
                                            'description': item['description'],
                                            'line_number': item['line_number']
                                        })
                else:
                    # If we can't parse the currently working task, fall back to original ordering
                    for main_task in all_main_tasks:
                        for subtask_group in main_task['subtasks']:
                            for item in subtask_group['items']:
                                if item['status'] == ' ':  # Pending subtask
                                    pending_subtasks.append({
                                        'main_task': main_task['number'],
                                        'main_task_title': main_task['title'],
                                        'group': subtask_group['number'],
                                        'group_title': subtask_group['title'],
                                        'description': item['description'],
                                        'line_number': item['line_number']
                                    })
            else:
                # No specific currently working task, use original ordering
                for main_task in all_main_tasks:
                    for subtask_group in main_task['subtasks']:
                        for item in subtask_group['items']:
                            if item['status'] == ' ':  # Pending subtask
                                pending_subtasks.append({
                                    'main_task': main_task['number'],
                                    'main_task_title': main_task['title'],
                                    'group': subtask_group['number'],
                                    'group_title': subtask_group['title'],
                                    'description': item['description'],
                                    'line_number': item['line_number']
                                })
            
            logger.info(f"Found {len(pending_subtasks)} pending subtasks out of {total_subtasks} total subtasks ({completed_subtasks} completed)")
            return (pending_subtasks, total_subtasks)
            
        except Exception as e:
            logger.error(f"Error parsing tasks list: {e}")
            return ([], 0)

    
    def get_next_pending_subtask(self) -> Optional[Dict[str, Any]]:
        """
        Get the next pending subtask from tasks_list.md.
        
        Returns:
            Dictionary with subtask details or None if no pending subtasks
        """
        pending_subtasks, _ = self.parse_tasks_list()
        return pending_subtasks[0] if pending_subtasks else None
    
    def update_subtask_status(self, line_number: int, new_status: str = 'x') -> bool:
        """
        Update the status of a subtask in tasks_list.md.
        
        Args:
            line_number: Line number of the subtask in the file (1-based)
            new_status: New status ('x' for completed, 'z' for skipped)
            
        Returns:
            True if successful, False otherwise
        """
        try:
            # Read the file content
            with open(self.tasks_file_path, 'r', encoding='utf-8') as f:
                lines = f.readlines()
            
            # Update the specific line
            if 1 <= line_number <= len(lines):
                line = lines[line_number - 1]
                # Replace the status marker [ ] with [x] or [z]
                updated_line = re.sub(r"- \[([^\]]*)\](.*)", f"- [{new_status}]\\2", line)
                lines[line_number - 1] = updated_line
                
                # Write the updated content back to the file
                with open(self.tasks_file_path, 'w', encoding='utf-8') as f:
                    f.writelines(lines)
                
                logger.info(f"Updated subtask at line {line_number} to status [{new_status}]")
                return True
            else:
                logger.error(f"Invalid line number: {line_number}")
                return False
                
        except Exception as e:
            logger.error(f"Error updating subtask status: {e}")
            return False
    
    def update_currently_working_on(self, task_description: str) -> bool:
        """
        Update the "Currently Working On" status in tasks_list.md.
        
        Args:
            task_description: The task description to set as currently working on
            
        Returns:
            True if successful, False otherwise
        """
        try:
            # Read the file content
            with open(self.tasks_file_path, 'r', encoding='utf-8') as f:
                lines = f.readlines()
            
            # Find and update the Currently Working On line
            updated = False
            for i, line in enumerate(lines):
                if line.strip().startswith('**Currently Working On:**'):
                    lines[i] = f"**Currently Working On:** {task_description}\n"
                    updated = True
                    break
            
            # If we didn't find the line, add it before the guidelines section
            if not updated:
                for i, line in enumerate(lines):
                    if line.strip().startswith('## Task Completion Guidelines'):
                        lines.insert(i, f"**Currently Working On:** {task_description}\n")
                        lines.insert(i, "\n")
                        updated = True
                        break
            
            # If still not found, append to the end
            if not updated:
                lines.append("\n## Current Task Status\n")
                lines.append(f"**Currently Working On:** {task_description}\n")
            
            # Write the updated content back to the file
            with open(self.tasks_file_path, 'w', encoding='utf-8') as f:
                f.writelines(lines)
            
            logger.info(f"Updated Currently Working On to: {task_description}")
            return True
            
        except Exception as e:
            logger.error(f"Error updating Currently Working On status: {e}")
            return False
    
    def inject_subtask_into_prompt(self, subtask_description: str, agent_prompt_path: str) -> bool:
        """
        Inject a subtask description into the io8subagent prompt at the Subtask User Prompt section.
        
        Args:
            subtask_description: The subtask to be injected
            agent_prompt_path: Path to the io8subagent.chatmode.md file
            
        Returns:
            True if successful, False otherwise
        """
        try:
            # Read the agent prompt file
            with open(agent_prompt_path, 'r', encoding='utf-8') as f:
                content = f.read()
            
            # Replace the placeholder with the actual subtask description
            # The placeholder is {subtask_description} in the io8subagent.chatmode.md file
            updated_content = content.replace('{subtask_description}', subtask_description)
            
            # Write the updated content back to the file
            with open(agent_prompt_path, 'w', encoding='utf-8') as f:
                f.write(updated_content)
            
            logger.info(f"Injected subtask into agent prompt: {subtask_description[:50]}...")
            return True
            
        except Exception as e:
            logger.error(f"Error injecting subtask into prompt: {e}")
            return False
    
    def execute_io8subagent(self, subtask_description: str, agent_prompt_path: str) -> bool:
        """
        Execute the io8subagent with the given subtask.
        
        Args:
            subtask_description: The subtask to execute
            agent_prompt_path: Path to the io8subagent.chatmode.md file
            
        Returns:
            True if successful, False otherwise
        """
        try:
            logger.info(f"Executing io8subagent with subtask: {subtask_description[:100]}...")
            
            # Execute the io8subagent using the SureQuoder Adapter
            from src.llm_clients.surequoder_adapter import SureQuoderAdapter
            from src.core.task_manager import TaskManager
            
            # Get the SureQuoder client
            gemini_client = SureQuoderAdapter()
            
            # Read the agent prompt
            with open(agent_prompt_path, 'r', encoding='utf-8') as f:
                agent_prompt = f.read()
            
            # Replace the placeholder with the actual subtask description
            agent_prompt = agent_prompt.replace('{subtask_description}', subtask_description)
            
            # Execute the agent with the updated prompt
            response = gemini_client.generate_single_response(
                agent_prompt, 
                working_dir=self.project_dir, 
                agent_name="io8subagent"
            )
            
            # Check if the execution was successful
            if isinstance(response, str) and not response.strip().lower().startswith("error generating response"):
                logger.info(f"Successfully executed io8subagent with subtask: {subtask_description[:50]}...")
                return True
            else:
                logger.error(f"Failed to execute io8subagent with subtask: {subtask_description[:50]}...")
                if response:
                    logger.error(f"Response: {str(response)[:200]}...")
                return False
                
        except Exception as e:
            logger.error(f"Error executing io8subagent: {e}")
            return False
    
    def process_all_subtasks(self, agent_prompt_path: str, start_from_index: int = 0) -> Dict[str, Any]:
        """
        Process all pending subtasks one by one in sequential order based on priority.
        
        Args:
            agent_prompt_path: Path to the io8subagent.chatmode.md file
            start_from_index: Index to start processing from (for resume functionality)
            
        Returns:
            Dictionary with processing results
        """
        results = {
            'total_subtasks': 0,
            'completed_subtasks': 0,
            'failed_subtasks': 0,
            'errors': []
        }
        
        try:
            # Get all pending subtasks in the correct sequential order
            # The parse_tasks_list method already handles resume logic based on "Currently Working On" status
            pending_subtasks, total_subtasks = self.parse_tasks_list()
            results['total_subtasks'] = total_subtasks
            
            # If start_from_index is provided and greater than 0, it means we want to skip some subtasks
            # However, parse_tasks_list already prioritizes subtasks based on "Currently Working On"
            # So we should only use start_from_index if it's specifically needed
            if start_from_index > 0:
                logger.info(f"Resuming from subtask index {start_from_index}")
                # Only slice if we really need to skip subtasks
                # But be careful not to skip subtasks that were already prioritized by parse_tasks_list
                pending_subtasks = pending_subtasks[start_from_index:]
            
            logger.info(f"Starting to process {len(pending_subtasks)} subtasks in sequential order")
            
            # Import task manager to update task state
            from src.core.task_manager import TaskManager
            task_manager = TaskManager()
            logger.info("Pending Subtasks:",pending_subtasks)
            
            # Process all pending subtasks
            # Note: i represents the index in the current processing batch
            # start_from_index is the offset from the total subtasks
            for i, subtask in enumerate(pending_subtasks):
                # Update task state with current subtask information
                try:
                    # Get the current task to extract task_id
                    import inspect
                    frame = inspect.currentframe()
                    # Walk up the call stack to find task_id
                    task_id = None
                    for _ in range(10):  # Look up to 10 frames
                        if frame and frame.f_back:
                            frame = frame.f_back
                            if 'task_id' in frame.f_locals:
                                task_id = frame.f_locals['task_id']
                                break
                
                    if task_id:
                        # Update task progress to show current subtask
                        # Position is i+1 since we're processing from the beginning of the prioritized list
                        current_agent = f"io8subagent (subtask {i+1}/{total_subtasks})"
                        progress = int(((i+1) / total_subtasks) * 100) if total_subtasks > 0 else 0
                        task_manager.update_task_progress(task_id, current_agent, progress)
                except Exception as update_error:
                    logger.warning(f"Could not update task state with subtask info: {update_error}")
                
                logger.info(f"Processing subtask {i+1}/{total_subtasks}: {subtask['description'][:50]}...")
                
                # Update the Currently Working On status
                currently_working_desc = f"Task {subtask['main_task']}.{subtask['group']} - {subtask['description']}"
                self.update_currently_working_on(currently_working_desc)
                
                logger.info(f"[ACTION] ✨ Operating on module: {subtask['description'][:50]}...")
                # Execute the io8subagent with the subtask
                execution_success = self.execute_io8subagent(subtask['description'], agent_prompt_path)
                logger.info("IO8 subagent returned response.")
                if execution_success:
                    # Update the subtask status to completed
                    if self.update_subtask_status(subtask['line_number'], 'x'):
                        results['completed_subtasks'] += 1
                        logger.info(f"[ACTION] ✅ Successfully completed component: {subtask['description'][:50]}...")
                        
                        # Update Currently Working On to indicate completion or move to next
                        if i + 1 < len(pending_subtasks):
                            # There are more subtasks, update to the next one
                            next_subtask = pending_subtasks[i + 1]
                            next_desc = f"Task {next_subtask['main_task']}.{next_subtask['group']} - {next_subtask['description']}"
                            self.update_currently_working_on(next_desc)
                        else:
                            # No more subtasks, mark as complete
                            self.update_currently_working_on("All tasks complete")
                    else:
                        results['errors'].append(f"Failed to update status for subtask: {subtask['description']}")
                        results['failed_subtasks'] += 1
                else:
                    results['errors'].append(f"Failed to execute subtask: {subtask['description']}")
                    results['failed_subtasks'] += 1
                    
                    # If a subtask fails, we should stop processing to maintain sequential order
                    # The user can fix the issue and then continue processing
                    logger.info("Stopping subtask processing due to failure. Fix the issue and continue.")
                    break
            
            logger.info(f"Subtask processing completed. Results: {results}")
            return results
            
        except Exception as e:
            logger.error(f"Error processing subtasks: {e}")
            results['errors'].append(f"Error processing subtasks: {e}")
            return results

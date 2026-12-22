
import re
import logging

# Mock logger
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class DynamicSubtaskProcessor:
    def __init__(self, tasks_file_path):
        self.tasks_file_path = tasks_file_path

    def parse_tasks_list(self):
        """
        Parse the tasks_list.md file to identify pending subtasks.
        Respects the "Currently Working On" field to prioritize subtasks.
        """
        try:
            with open(self.tasks_file_path, 'r', encoding='utf-8') as f:
                content = f.read()
            
            lines = content.split('\n')
            all_main_tasks = []
            current_main_task = None
            current_subtask_group = None
            
            for i, line in enumerate(lines):
                line = line.strip()
                
                # Check for main task headers
                main_task_match = re.match(r"^## Task (\d+): \[(.+)\] (.+)$", line)
                if not main_task_match:
                     # Try alternative format without brackets
                     main_task_match = re.match(r"^## Task (\d+): (.+)$", line)
                
                if main_task_match:
                    # Save previous main task if exists
                    if current_main_task:
                        all_main_tasks.append(current_main_task)
                    
                    if len(main_task_match.groups()) == 3:
                        task_num = main_task_match.group(1)
                        test_status = main_task_match.group(2) # Actually title if format 1? No.
                        # Wait, the regex in the file was:
                        # r"^## Task (\d+): \[(.+)\] (.+)$" -> group 1=num, group 2=STATUS?, group 3=Title?
                        # Let's check the user file: "## Task 1: [FULL-STACK] Setup..."
                        # So group 2 is "FULL-STACK", group 3 is "Setup..."
                        task_title = main_task_match.group(3).strip()
                        test_status = "" # Not capturing test status in this regex really
                    else:
                        task_num = main_task_match.group(1)
                        task_title = main_task_match.group(2).strip()
                        test_status = ""
                    
                    current_main_task = {
                        'number': task_num,
                        'title': task_title,
                        'test_status': test_status,
                        'description': '',
                        'subtasks': []
                    }
                    current_subtask_group = None # Reset subtask group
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
            
            # If "All tasks complete" is detected, return empty pending list immediately
            if currently_working_on and currently_working_on.lower() in ["all tasks complete", "complete", "finished", "done", "none"]:
                logger.info("All tasks marked as complete in tasks_list.md")
                return ([], total_subtasks)

            # If there's a currently working task, prioritize subtasks from that task
            if currently_working_on:
                # Parse the currently working task to find the main task and subtask group
                # Format is usually "Task X.X - Description" or "Task X - Description"
                task_match = re.match(r"Task\s+(\d+(?:\.\d+)?)(?:\s*-\s*(.+))?$", currently_working_on, re.IGNORECASE)
                if task_match:
                    target_task_full = task_match.group(1)
                    # Extract just the main task number (e.g. "1.1.1" -> "1")
                    target_task = target_task_full.split('.')[0]
                    logger.info(f"Target task extracted: {target_task} from {target_task_full}")
                    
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

# Create mock file with user content
content = """# Project Tasks List

## Task 1: [FULL-STACK] Setup and Initial To-Do Module Integration
Establish the foundational structure for the To-Do application. This includes creating the lazy-loaded Angular feature module within the existing boilerplate, integrating it into the navigation, and setting up the basic RESTful API endpoints for To-Do items on the backend.

### 1.1 Frontend Module Setup
- [x] Create a new lazy-loaded Angular feature module for To-Do items.
- [x] Implement basic routing for the To-Do module.
- [x] Add To-Do module to the main application navigation.

### 1.2 Backend API Endpoint Creation
- [x] Define the To-Do item data model (e.g., ID, title, description, completed status).
- [x] Create basic RESTful API endpoints for To-Do items (e.g., /api/todos).
- [x] Implement initial database schema for To-Do items.

### 1.3 Initial Integration
- [x] Verify frontend module loading and navigation.
- [ ] Test backend API endpoints with a simple client (e.g., Postman/curl).

## Task 2: [FULL-STACK] Implement Core To-Do Item Management (CRUD)
Develop the complete functionality for users to create, view, edit, mark as complete/incomplete, and delete To-Do items. This involves both frontend UI development (forms, list display with actions) and backend API implementation for persistent data storage and manipulation.

### 2.1 Backend Data Model & Repository
- [ ] Define the To-Do item data model (e.g., ID, title, description, completed status).
- [ ] Implement initial database schema for To-Do items.

### 2.2 Backend CRUD API Endpoints
- [ ] Implement API endpoints for creating new To-Do items.
- [ ] Implement API endpoints for retrieving all To-Do items.
- [ ] Implement API endpoints for retrieving a single To-Do item by ID.
- [ ] Implement API endpoints for retrieving a single To-Do item by ID.
- [ ] Implement API endpoints for updating an existing To-Do item.
- [ ] Implement API endpoints for deleting a To-Do item.
- [ ] Ensure proper error handling and validation for all API operations.

### 2.3 Frontend To-Do List Display
- [ ] Create a component to display a list of To-Do items.

### 2.4 Frontend Create/Edit Form
- [ ] Implement a form for creating new To-Do items.
- [ ] Add functionality to edit existing To-Do items in the UI.

### 2.5 Frontend To-Do Action Buttons
- [ ] Implement a toggle for marking To-Do items as complete/incomplete.
- [ ] Add a delete button for each To-Do item with confirmation.
- [ ] Integrate frontend components with the backend API services.

## Task 3: [FULL-STACK] Enhance To-Do List Filtering and Sorting
Add advanced features to improve the usability of the To-Do list. This includes implementing filtering capabilities based on completion status (e.g., All, Active, Completed) and enabling sorting of tasks by various criteria such as creation date, due date, or title, across both frontend and backend.

### 3.1 Backend Filtering Logic
- [ ] Modify API endpoints to support filtering To-Do items by completion status.
- [ ] Ensure efficient querying for filtered results.

### 3.2 Backend Sorting Logic
- [ ] Implement backend logic for sorting To-Do items by various criteria (e.g., creation date, due date, title).
- [ ] Ensure efficient querying for sorted results.

### 3.3 Frontend Filter UI
- [ ] Add UI controls (e.g., buttons, dropdowns) for filtering To-Do items by status (All, Active, Completed).

### 3.4 Frontend Sort UI
- [ ] Implement UI controls (e.g., dropdown, column headers) for sorting To-Do items.

### 3.5 Frontend Integration of Filtering and Sorting
- [ ] Integrate frontend filtering and sorting controls with backend API calls.
- [ ] Persist filtering and sorting preferences (optional, e.g., using local storage).

## Task 4: [FRONTEND] Implement Responsive UI and User Feedback
Ensure the To-Do application provides an optimal user experience across all devices and screen sizes by implementing a fully responsive design leveraging the Clarity Design System. Additionally, integrate clear visual feedback mechanisms for user actions, suchs as loading indicators, success messages, and validation errors.

### 4.1 Responsive Layout with Clarity
- [ ] Apply Clarity Design System components and styles for a responsive layout.

### 4.2 Mobile and Tablet Adaptations
- [ ] Ensure optimal display on various screen sizes (mobile, tablet, desktop).
- [ ] Test UI responsiveness using browser developer tools.

### 4.3 Loading Indicators
- [ ] Implement loading indicators for asynchronous operations (e.g., API calls).

### 4.4 Success and Error Messages
- [ ] Display success messages for successful user actions (e.g., To-Do created, updated).
- [ ] Show clear validation error messages for form inputs.

### 4.5 Confirmation Dialogs
- [ ] Implement confirmation dialogs for destructive actions (e.g., deleting a To-Do).

## Task 5: [FULL-STACK] Performance Optimization and Security Baseline
Address non-functional requirements related to application performance and security. This involves optimizing data loading and rendering times, ensuring efficient CRUD operations, and implementing foundational security measures like input validation and HTTPS communication between frontend and backend.

### 5.1 Data Loading Optimization (Pagination/Infinite Scrolling)
- [ ] Implement pagination or infinite scrolling for the To-Do list to optimize data loading.

### 5.2 API Response and Query Optimization
- [ ] Optimize database queries and API responses for faster data retrieval.

### 5.3 Frontend Asset Optimization
- [ ] Implement client-side caching mechanisms (if applicable) for static assets or frequently accessed data.
- [ ] Minify and bundle frontend assets for faster loading times.

### 5.4 Input Validation (Frontend and Backend)
- [ ] Implement input validation on both frontend and backend to prevent common vulnerabilities (e.g., XSS, SQL injection).

### 5.5 Secure Communication (HTTPS)
- [ ] Configure HTTPS for secure communication between frontend and backend.

### 5.6 Authentication/Authorization Baseline
- [ ] Implement basic authentication/authorization mechanisms (if required by overall project scope).

### 5.7 Error Logging and Monitoring
- [ ] Ensure proper error logging and monitoring without exposing sensitive information.

## Task X: Application Smoke Test
Perform a smoke test to ensure the core functionalities of the To-Do application are working as expected after initial development.

### X.1 Basic Application Load Test
- [ ] Verify that the application loads without errors in the browser console.

### X.2 To-Do Item Creation Test
- [ ] Create a new To-Do item and verify it appears in the list.

### X.3 To-Do Item Read/List Test
- [ ] Navigate to the To-Do list module successfully.

### X.4 To-Do Item Update Test
- [ ] Edit an existing To-Do item and verify the changes.

### X.5 To-Do Item Deletion Test
- [ ] Delete a To-Do item and verify its removal from the list.

### X.6 Filtering and Sorting Test
- [ ] Test basic filtering and sorting functionalities.

### X.7 Backend Service Startup Test
- [ ] Verify that all backend services start without errors.

### X.8 Backend CRUD API Direct Test
- [ ] Use a tool (e.g., Postman, curl) to test each CRUD API endpoint directly.
- [ ] Verify data persistence by restarting the backend and checking if To-Do items are still present.
- [ ] Check backend logs for any unhandled errors or warnings during operations.

## Current Task Status
**Currently Working On:** Task 1.1.1 - Add To-Do module to the main application navigation.
**Next Task:** Task 1 - [FULL-STACK] Setup and Initial To-Do Module Integration
**Completed Tasks:** Subtask creation for all main tasks is complete., Task 1.1.1 - Create a new lazy-loaded Angular feature module for To-Do items., Task 1.1.2 - Implement basic routing for the To-Do module., Task 1.1.3 - Add To-Do module to the main application navigation., Task 1.2.1 - Define the To-Do item data model (e.g., ID, title, description, completed status)., Task 1.2.2 - Create basic RESTful API endpoints for To-Do items (e.g., /api/todos)., Task 1.2.3 - Implement initial database schema for To-Do items., Task 1.3.1 - Verify frontend module loading and navigation.
"""

with open('tasks_list_repro.md', 'w', encoding='utf-8') as f:
    f.write(content)

processor = DynamicSubtaskProcessor('tasks_list_repro.md')
pending, total = processor.parse_tasks_list()

print(f"Total tasks: {total}")
print(f"Pending tasks: {len(pending)}")
if pending:
    print(f"First pending task: {pending[0]['description']}")
    print(f"First pending task group: {pending[0]['group']}")
    print(f"First pending task main: {pending[0]['main_task']}")

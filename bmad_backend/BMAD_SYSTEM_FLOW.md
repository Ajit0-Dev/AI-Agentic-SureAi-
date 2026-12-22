# BMAD System Flow Explanation

Ye system ek **Structured Multi-Agent Workflow** follow karta hai. Jab aap koi prompt dete hain, toh woh seedha ek LLM (AI) ke paas nahi jaata, balki ek "Manufacturing Line" ki tarah process hota hai.

Yahan poora detail flow hai ki aapka prompt kaise process hota hai:

### **1. Entry Point (API Call)**
*   **Action**: Aap frontend se prompt submit karte hain via `POST /api/tasks`.
*   **Code**: `src/routes/bmad_api.py` -> `create_task` function.
*   **Kya hota hai**: System ek `task_id` generate karta hai aur background mein **Master Workflow** start kar deta hai. Aapko turant response milta hai ki "Task Started".

### **2. Orchestration (The "Manager")**
*   **Engine**: `MasterWorkflow` (`src/workflows/master_workflow.py`).
*   **Kaam**: Yeh decide karta hai ki kaunse Agents kis sequence mein kaam karenge.
*   **Default Flow**: Usually yeh sequence follow hoti hai:
    1.  **Architect**: Plan banata hai.
    2.  **Developer**: Code likhta hai (multiple loops mein).
    3.  **Tester**: Code test karta hai.
    *(Agar aapne specific workflow select kiya hai, toh wahi follow hoga).*

### **3. Agent Execution (The "Workers")**
Har Agent (e.g., Developer) ke paas apna "System Prompt" hota hai (jo `src/agents/` mein define hai).
**Master Workflow** har agent ke liye ek packet banata hai:
*   **User Prompt**: Aapka original question.
*   **Context**: Pichle agents ka kaam (e.g., Architect ka plan).
*   **Agent Instructions**: Us agent ka specific rule (e.g., "Tum sirf python code likho").

### **4. LLM API Call (The "Brain")**
*   **Client**: `GeminiCLIClient` (`src/llm_clients/gemini_cli_client.py`).
*   **API Used**: Yeh system **Google Gemini Models** (default: `gemini-2.5-flash`) use kar raha hai via **Google Gemini CLI tool**.
*   **Integration**: Yeh direct HTTP request nahi bhejta, balki terminal command run karta hai:
    ```bash
    gemini --yolo --model gemini-2.5-flash --include-directories /path/to/project ...
    ```
    Isse AI ko aapke pure project ka context mil jata hai.

### **5. Loop & Self-Correction**
*   **Developer/Tester Loop**: Sirf ek baar prompt bhej kar rukta nahi hai.
*   Agar code mein error aata hai, toh **Developer Agent** wapas run hota hai (Retries) jab tak code sahi na ho jaye ya limit na cross ho jaye.

### **Flow Diagram**

```mermaid
graph TD
    User[User Prompt] --> API[API: /api/tasks]
    API --> Workflow[Master Workflow Engine]
    
    subgraph "Agent Cycle"
        Workflow --> Agent1[Agent 1: Architect]
        Agent1 --> LLM[Gemini API (gemini-2.5-flash)]
        LLM --> Agent1
        Agent1 --> Context[Shared Context/Memory]
        
        Context --> Agent2[Agent 2: Developer]
        Agent2 -- Code Gen --> LLM
        LLM -- Code --> Agent2
        
        Agent2 -- Verify --> Agent3[Agent 3: Tester]
    end
    
    Agent3 --> Result[Final Code / Output]
```

**Short Answer**: Aapka prompt **Master Workflow** ke through alag-alag **Agents** (Architect, Developer) ke paas jata hai, jo **Google Gemini API** (`gemini-2.5-flash`) ko call karke code generate aur fix karte hain.

---

## **BMAD End-to-End Execution Flow (Poora Safar)**

Aapka task submit karne se lekar code ready hone tak ka poora process neeche diya gaya hai:

### **1. Station 1: API & Task Manager (`src/routes/bmad_api.py`)**
*   **Request**: Aapne "Build a Login System" likha.
*   **Action**: API system `TaskManager` ko bolta hai ek naya space (Folder + DB Record) banane ke liye.
*   **Response**: Aapko turant `task_id` mil jata hai, lekin kaam peeche chalu rehta hai.

### **2. Station 2: The Orchestrator (`src/workflows/master_workflow.py`)**
*   **Logic**: Yeh manager decide karta hai ki kaunsa agent kab aayega.
*   **Loop**: Agents ek sequence mein chalte hain (Sequence Flow).
*   **Context**: Har agent ko pichle agent ka kaam bataya jata hai taaki coordination bana rahe.

### **3. Station 3: The Brain Interface (`src/llm_clients/surequoder_adapter.py`)**
*   **AI Call**: Har agent ke liye system Gemini AI ko ek bada prompt bhejta hai.
*   **Prompt Items**:
    *   Agent ka role (e.g., "You are an Architect").
    *   Aapka main prompt.
    *   Pichle agents ke banaye hue documents.
    *   Instructions (kaunsi files banani hain).

### **4. Station 4: The Factory Floor (`src/core/sequential_document_builder.py`)**
*   **Real Work**: Yeh sabse important part hai. Yahan actual files banti hain.
*   **Gemini CLI**: System terminal commands (jaise `mkdir`, `touch`) bhejta hai Gemini CLI ko.
*   **File Creation**: AI code likhta hai aur CLI usse seedha aapke project folder mein save kar deti hai.
*   **Sub-tasks**: Ye engine `tasks_list.md` maintain karta hai. Jab tak saare tasks khatam nahi hote, Developer kaam karta rehta hai.

### **5. Station 5: Loops & Self-Correction**
*   **Developer Retry**: Agar Developer ka kaam adhura hai, toh system usse wapas chala deta hai (Max 5 attempts).
*   **Tester Check**: Tester code check karta hai. Agar fail hua, toh Developer ko wapas "Fix" karne ka order milta.

### **6. Finish Line: Completion**
*   Jab saare agents (Architect -> Developer -> Tester -> DevOps) apna kaam finish kar dete hain, task status `COMPLETED` ho jata hai.
*   Saara code `output/tasks/<task_id>/` folder mein mil jata hai.

---

### **End-to-End Flow Summary (Diagram)**

```mermaid
sequenceDiagram
    participant User
    participant API
    participant Workflow as MasterWorkflow
    participant Brain as SureQuoder (Gemini)
    participant Factory as SeqDocBuilder (CLI)

    User->>API: Create Task ("Build App")
    API->>User: 201 Created (task_id)
    Note over API, Factory: Background Process Starts
    Workflow->>Brain: Phase 1: Planning (Architect)
    Brain-->>Workflow: Architectural Design
    Workflow->>Factory: Execute Commands
    Factory->>Factory: Create architect_doc.md
    
    Workflow->>Brain: Phase 2: Execution (Developer)
    Loop Developer Tasks
        Brain-->>Workflow: Code Snippets
        Workflow->>Factory: Write Files (Terminal)
    End
    
    Workflow->>Brain: Phase 3: Verification (Tester)
    Brain-->>Workflow: Test Results
    Workflow->>API: Mark Task Completed
```

### **Key References**
*   **Process Entry**: [src/routes/bmad_api.py](file:///Users/Gaurav%20Kumar/Desktop/Workspace/PythonWorkspace/bmad27/bmad7.7/abhisek27jan/SureAi/bmad_backend/src/routes/bmad_api.py)
*   **Core Loop**: [src/workflows/master_workflow.py](file:///Users/Gaurav%20Kumar/Desktop/Workspace/PythonWorkspace/bmad27/bmad7.7/abhisek27jan/SureAi/bmad_backend/src/workflows/master_workflow.py)
*   **File Engine**: [src/core/sequential_document_builder.py](file:///Users/Gaurav%20Kumar/Desktop/Workspace/PythonWorkspace/bmad27/bmad7.7/abhisek27jan/SureAi/bmad_backend/src/core/sequential_document_builder.py)
*   **Flow Sheet**: `BMAD_SYSTEM_FLOW.md` (Aapke project root mein)

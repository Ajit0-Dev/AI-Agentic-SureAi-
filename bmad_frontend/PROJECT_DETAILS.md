# SureAi Frontend Project Overview

## 🎯 Project Objective (Udeshya)
**SureAi (Multi-Agent Development System)** ek advanced interface hai jo multiple AI "Agents" ko orchestrate karke complex software development tasks perform karne ke liye design kiya gaya hai. Ye project ek "Control Center" ki tarah kaam karta hai jahan user apne requirements deta hai aur system alag-alag specialist AI agents (jaise Product Manager, Architect, Developer) ko manage karke result generate karta hai.

Iska design **Claude-like chat interface** se inspire hai, lekin isme "Agentic Capabilities" integrated hain jo background me heavy computational tasks perform karte hain.

---

## 🏗️ Technical Architecture
Project 3 main layers me divide hai:

### 1. Frontend (React + Vite)
*   **Path**: `/SureAi_frontend`
*   **Port**: 5005 (Development)
*   **Technologies**:
    *   **React 19**: Latest UI library.
    *   **Vite**: Fast build tool and dev server.
    *   **Tailwind CSS v4**: Utility-first styling.
    *   **Shadcn/UI**: High-quality UI components (Radix primitives based).
    *   **Lucide React**: Icons.
*   **Role**: User interaction, workflow visualization, agent management, and real-time monitoring.

### 2. JobPro Service (Middle Layer / Reliability)
*   **File**: `src/services/jobProService.js`
*   **Role**: Robust Task Queue System.
*   **Functionality**:
    *   **Queueing**: Ye ensure karta hai ki tasks lost na hon.
    *   **Retries**: Network glitch hone par retry karta hai.
    *   **Persistence**: `localStorage` ka use karke tasks ko persist karta hai taaki browser refresh par data na ude.
    *   **Throttling**: Backend overload prevent karne ke liye rate-limiting handle karta hai.

### 3. Backend (Python - SureAi_system)
*   **Port**: 5006
*   **Role**: "Brain" of the system.
*   **Functionality**: Yahan actual Agents (LLM based) run karte hain jo code likhte hain, files analyze karte hain aur tools execute karte hain.

---

## ⚙️ Core Modules & Workflow (Kaise Work Karta Hai)

### 1. 💬 Chat Interface
*   **File**: `src/components/ChatInterface.jsx`
*   **Kaam**: User se natural language me prompt leta hai (e.g., "Make a To-Do App").
*   **Process**:
    1.  User input type karta hai.
    2.  `JobProService` ke through task submit hota hai.
    3.  Backend se response stream hota hai aur chat bubble me dikhta hai.

### 2. 🤖 Agent Management
*   **File**: `src/components/AgentManager.jsx`
*   **Concept**: System "Specialist Agents" use karta hai.
*   **Features**:
    *   User existing agents ke prompts edit kar sakta hai.
    *   New "Custom Agents" create kar sakta hai specific tasks ke liye.
    *   Agents ko copy/clone karne ki suvidha.

### 3. 🔄 Workflow Orchestration
*   **Files**: `src/components/WorkflowManager.jsx`, `WorkflowSelector.jsx`
*   **Concept**: Ek bada task ek single agent nahi kar sakta. Isliye "Walkthrough" ya "Workflow" banaya jata hai.
*   **Typical Flow**:
    *   `Manager Agent` -> Plan banata hai.
    *   `Dev Agent` -> Code likhta hai.
    *   `Reviewer Agent` -> QA karta hai.
*   **UI**: Drag-and-drop interface jahan user ye sequence decide kar sakta hai.

### 4. 📊 Task Monitoring
*   **File**: `src/components/TaskMonitor.jsx`
*   **Kaam**: Transparency provide karna.
*   **Display**:
    *   Kaunsa Agent abhi kaam kar raha hai?
    *   Kya status hai (Running/Completed/Failed)?
    *   Logs aur output real-time me update hote hain.

---

## 🚀 Execution Flow (End-to-End)

Jab aap ek task "Start" karte hain:

1.  **Submission**: Frontend se request **JobPro** queue me jaati hai.
2.  **API Call**: JobPro data ko validate karke Backend API (`http://localhost:5006/api/tasks`) par POST karta hai.
3.  **Agent Activation**: Backend relevant agents ko wake up karta hai based on selected Workflow.
4.  **Action**: Agents tools use karte hain (File Read, Write, Run Command) jo user ke system par execute hote hain.
5.  **Feedback**: Backend continuous status updates bhejta hai jo Frontend (`TaskMonitor`) par dikhte hain.

---

## 🛠️ Key Configuration Files
*   `src/config/environment.js`: Centralized Config (API URLs, Ports). Yahan humne fix kiya tha port **5006**.
*   `vite.config.js`: Vite server settings (Port 5005, Proxy).
*   `tailwind.config.js` / `index.css`: Design system configuration.

## 📝 Developer Notes
*   **State Management**: React `useState` aur `useEffect` hooks ka extensive use hai. Context API heavy global state ke liye use nahi hui hai, jo component-level isolation maintain rakhti hai.
*   **Config**: Kabhi bhi backend port change ho, `environment.js` hi Single Source of Truth hai.

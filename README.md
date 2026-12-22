# SUreAI (BMAD) — Multi-Agent AI Workflow Orchestrator

Automated multi-agent software development orchestrator that coordinates specialized AI agents (**Architect → Developer → Tester**) in a structured, self-correcting pipeline to plan, build, and verify software projects.

## ✨ Key Features

- **Structured Multi-Agent Pipeline (`MasterWorkflow`):** Coordinates **Architect**, **Developer**, and **Tester / QA** agents sequentially with shared markdown artifacts (`architect_doc.md`, `tasks_list.md`) to manage context efficiently.
- **Self-Correction Loops:** QA failures feed structured feedback back into the Developer agent with bounded retries until checks pass or the retry threshold is reached.
- **Two-Tier API Key & Provider Rotation:**
  - **Key-level rotation** marks exhausted keys and switches to the next prioritized active key.
  - **Provider-level failover** shifts automatically across configured LLM providers (e.g., Gemini, OpenAI) when keys are depleted.
- **Asynchronous Task API:** REST API creates a task record, returns a `task_id` immediately (`201 Created`), and executes orchestration in the background.
- **MCP Handlers & Docker Compose:** Includes Model Context Protocol (`mcp_handlers/`) integration and `docker-compose.yml` with persistent volume mounts.

## 🏗️ Architecture

```
User / API Request (/api/tasks)
        │
        ▼
  MasterWorkflow (Orchestrator)
        │
        ├── Phase 1: Architect  ──► Design & execution plan
        ├── Phase 2: Developer  ──► Iterative code generation (tasks_list.md)
        └── Phase 3: Tester/QA  ──► Verification & retry loop back to Developer
```

For deeper workflow and failover details, see:
- [`bmad_backend/BMAD_SYSTEM_FLOW.md`](bmad_backend/BMAD_SYSTEM_FLOW.md)
- [`documentation/api_provider_rotation_logic.md`](documentation/api_provider_rotation_logic.md)

## 🛠️ Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, Shadcn/UI (Radix primitives), Lucide React, Nginx
- **Backend:** Python, Flask, FastAPI, SQLAlchemy, Pydantic
- **LLM & Agents:** Google GenAI (`gemini-2.5-flash` / Gemini CLI), OpenAI, MCP (`mcp>=0.1.0`)
- **Testing & Automation:** pytest, Selenium
- **Storage & Infra:** SQLite, Docker, Docker Compose

## 🚀 Quick Start

### Backend
```bash
cd bmad_backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
```

Create a `.env` file in `bmad_backend/` with your required LLM API keys (e.g. `GEMINI_API_KEY`, `OPENAI_API_KEY`), then run:

```bash
python src/main.py
```

### Frontend
```bash
cd bmad_frontend
npm install
npm run dev
```

### Docker Compose

```bash
docker compose up --build
```

> **Note:** Configure your `.env` files before running Compose (`frontend` serves on port `5005`, `backend` on port `5006`).

## 📁 Repository Structure

```text
SUreAI/
├── bmad_frontend/         # React 19 + Vite + Tailwind v4 + Shadcn/UI control center
│   ├── src/
│   │   ├── components/    # Chat, Agent, Workflow, MCP, Provider & Task Monitor UI
│   │   ├── config/        # Environment & JobPro config
│   │   ├── context/       # AuthContext
│   │   └── services/      # authService & jobProService
│   ├── nginx.conf
│   ├── package.json
│   └── vite.config.js
├── bmad_backend/          # Orchestrator API, workflows, agents, LLM clients & MCP handlers
│   ├── src/
│   │   ├── agents/        # Specialized agent definitions
│   │   ├── core/          # Execution & document builder
│   │   ├── llm_clients/   # Provider adapters & key/provider rotation
│   │   ├── mcp_handlers/  # MCP integration handlers
│   │   ├── routes/        # REST API endpoints
│   │   └── workflows/     # MasterWorkflow orchestration engine
│   ├── tests/             # Key migration & multi-key rotation tests
│   └── requirements.txt
├── documentation/
│   └── api_provider_rotation_logic.md
├── Dockerfile_backend
├── Dockerfile_frontend
└── docker-compose.yml
```

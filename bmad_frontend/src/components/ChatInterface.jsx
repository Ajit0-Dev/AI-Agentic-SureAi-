import React, { useState, useEffect, useRef } from "react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Textarea } from "./ui/textarea";
import { Alert, AlertDescription } from "./ui/alert";
import { ScrollArea } from "./ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import {
  Send,
  Eye,
  RefreshCw,
  RotateCcw,
  X,
  Activity,
  Bot,
  Upload,
  ChevronLeft,
  Settings,
  Play,
  ExternalLink,
  Folder,
  Clock,
  FileText,
  Plus,
  GitBranch,
  Package,
  FolderOpen,
  ChevronRight,
  Home,
} from "lucide-react";
import ChatMessage from "./ChatMessage";
import WorkflowSelector from "./WorkflowSelector";
import { API_BASE_URL } from "../config/environment";
import jobProService from "../services/jobProService.js";
import SubworkflowSlider from "./SubworkflowSlider";
import ProviderModelSelector from "./Provider/ProviderModelSelector";
import InlineTaskProgress from "./InlineTaskProgress";
import TaskCompleteCard from "./TaskCompleteCard";
import authService from "../services/authService";


// ─── Helpers ──────────────────────────────────────────────────────────────────
function normalizeSequence(seq) {
  if (Array.isArray(seq)) return seq;
  if (typeof seq === "string") {
    try { return JSON.parse(seq); } catch { return []; }
  }
  return [];
}

const STATUS_COLORS = {
  in_progress: "bg-primary/10 border-primary/20 text-primary font-semibold",
  queued:      "bg-amber-500/10 border-amber-500/20 text-amber-600 font-semibold",
  pending:     "bg-indigo-500/10 border-indigo-500/20 text-indigo-400 font-semibold",
  completed:   "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 font-semibold",
  failed:      "bg-red-500/10 border-red-500/20 text-red-500 font-semibold",
  cancelled:   "bg-muted/10 border-border/40 text-muted-foreground/60 font-semibold",
};

// ─── Component ────────────────────────────────────────────────────────────────
const ChatInterface = ({
  task,
  onBack,
  onRefresh,
  selectedWorkflow,
  onWorkflowSelect,
  agents,
  selectedFiles,
  onFileSelect,
  onFileRemove,
  recentTasks = [],
  onSelectTask,
  selectedTaskId,
  selectedChatId,
  providers = [],
  selectedProviderId = null,
  onProviderChange = () => {},
  isLoadingProviders = false,
}) => {
  // ── State ──────────────────────────────────────────────────────────────────
  const [showRightPanel,          setShowRightPanel]          = useState(false);
  const [isMaximized,             setIsMaximized]             = useState(false);
  const [monitorData,             setMonitorData]             = useState(null);
  const [loading,                 setLoading]                 = useState(false);
  const [visibleLogs,             setVisibleLogs]             = useState([]);
  const [userPrompt,              setUserPrompt]              = useState("");
  const [flfFolderName,           setFlfFolderName]           = useState("");
  const [flfUrl,                  setFlfUrl]                  = useState("");
  const [isSubmitting,            setIsSubmitting]            = useState(false);
  const [isResuming,              setIsResuming]              = useState(false);
  const [chatHistory,             setChatHistory]             = useState([]);
  const [tokenCounts,             setTokenCounts]             = useState({ input: 0, output: 0, total: 0 });
  const [notification,            setNotification]            = useState(null);
  const [frontendUrl,             setFrontendUrl]             = useState("");
  const [creatingShare,           setCreatingShare]           = useState(false);
  const [shareError,              setShareError]              = useState(null);
  const [apiStatus,               setApiStatus]               = useState({ quotaExhausted: false, keyRotation: false, noKeysAvailable: false, retryAttempts: 0, lastError: null });
  const [memory,                  setMemory]                  = useState({ history: [] });
  const [isConfigCollapsed,       setIsConfigCollapsed]       = useState(true);

  // ── Derived State ──
  const isExecuting = monitorData?.is_alive || loading || isSubmitting || isResuming;
  const currentTaskStatus = monitorData?.status || task.status;
  const isTaskActive = currentTaskStatus === "in_progress" || currentTaskStatus === "queued";
  const [showMemoryModal,         setShowMemoryModal]         = useState(false);
  const [memoryDraft,             setMemoryDraft]             = useState("");
  const [savingMemory,            setSavingMemory]            = useState(false);
  const [historicalTask,          setHistoricalTask]          = useState(null);
  const [autoScrollLogs,          setAutoScrollLogs]          = useState(true);
  const [selectedWorkflowSeq,     setSelectedWorkflowSeq]     = useState([]);
  const [showRecentTasks,         setShowRecentTasks]         = useState(false);
  // File browser dialog state
  const [showFileDialog,          setShowFileDialog]          = useState(false);
  const [fileDialogPath,          setFileDialogPath]          = useState("");
  const [fileDialogEntries,       setFileDialogEntries]       = useState([]);
  const [fileDialogLoading,       setFileDialogLoading]       = useState(false);
  const [fileContentPath,         setFileContentPath]         = useState("");
  const [fileContent,             setFileContent]             = useState("");

  // ── Refs ───────────────────────────────────────────────────────────────────
  const chatContainerRef    = useRef(null);
  const chatEndRef          = useRef(null);
  const prevChatLenRef      = useRef(0);
  const refreshIntervalRef  = useRef(null);
  const fileInputRef        = useRef(null);
  const logsBufferRef       = useRef([]);
  const lastSeqRef          = useRef(0);

  // ── Helpers ────────────────────────────────────────────────────────────────
  const showNotification = (message, type = "info") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const eff = () => task || historicalTask;

  const getProjectFolderName = () => {
    const folder = monitorData?.project_path || "";
    if (!folder) return "";
    return folder.split("/").filter(Boolean).slice(-1)[0] || folder;
  };

  // ── Data fetchin ──────────────────────────────────────────────────────────
  const fetchMonitorData = async () => {
    const t = eff();
    if (!t) return;
    try {
      const res = await fetch(`${API_BASE_URL}/tasks/${t.task_id}/monitor`, {
        headers: {
          ...authService.getAuthHeader()
        }
      });
      if (!res.ok) return;
      const data = await res.json();
      setMonitorData(data);

      if (typeof data.frontend_url === "string" && data.frontend_url.startsWith("http")) {
        setFrontendUrl(data.frontend_url);
      }
    } catch (e) { console.error("fetchMonitorData:", e); }
    // Token counts
    try {
      const tr = await fetch(`${API_BASE_URL}/tasks/${(eff()).task_id}/tokens`, {
        headers: {
          ...authService.getAuthHeader()
        }
      });
      if (tr.ok) {
        const td = await tr.json();

        setTokenCounts({
          input:  Number(td.input  || td.input_tokens  || 0),
          output: Number(td.output || td.output_tokens || 0),
          total:  Number(td.total  || td.total_tokens  || 0),
        });
      }
    } catch (_) {}
  };

  const fetchLogsIncremental = async () => {
    const t = eff();
    if (!t) return;
    try {
      const params = new URLSearchParams({ limit: "500", after_seq: String(lastSeqRef.current || 0) });
      const res = await fetch(`${API_BASE_URL}/tasks/${t.task_id}/cli-logs?${params}`, {
        headers: {
          ...authService.getAuthHeader()
        }
      });
      if (!res.ok) return;
      const data = await res.json();

      const newLogs = Array.isArray(data.cli_logs) ? data.cli_logs : [];
      if (newLogs.length > 0) {
        const combined = [...(logsBufferRef.current || []), ...newLogs].sort((a, b) => Number(a.seq || 0) - Number(b.seq || 0));
        const seen = new Set();
        const deduped = combined.filter((l) => { const k = Number(l.seq || 0); if (seen.has(k)) return false; seen.add(k); return true; });
        
        // --- THE CRITICAL FIX ---
        // Reduce from slice(-2000) to slice(-100) to prevent React DOM explosions and UI freezing.
        const trimmed = deduped.slice(-100); 
        
        logsBufferRef.current = trimmed;
        lastSeqRef.current = Number(data.last_seq || trimmed[trimmed.length - 1]?.seq || 0);
        setVisibleLogs(trimmed);

        // API status from logs
        const recent = trimmed.slice(-20);
        const ns = { quotaExhausted: false, keyRotation: false, noKeysAvailable: false, retryAttempts: 0, lastError: null };
        recent.forEach((log) => {
          const m = (log.message || "").toLowerCase();
          if (m.includes("429") || m.includes("quota") || m.includes("resource_exhausted")) {
            ns.quotaExhausted = true; ns.lastError = log.message;
          }
          if (
            m.includes("rotation complete:") ||
            m.includes("key rotation") ||
            m.includes("api key rotated") ||
            m.includes("key rotation successful") ||
            m.includes("auto-resuming")
          ) ns.keyRotation = true;
          if (m.includes("no more keys") || m.includes("no_keys_available") || m.includes("all exhausted")) ns.noKeysAvailable = true;

          const isRotationMsg = (
            (log.message?.includes("Rotation complete:") ||
             log.message?.includes("API key rotated due to quota exhaustion"))
          ) && !log._rotHandled;

          if (isRotationMsg) {
            log._rotHandled = true;
            const msg = `🔄 **Key rotated** due to quota limits. Auto-resuming with new provider key...`;
            setChatHistory(prev => {
              if (prev.some(p => p.content === msg)) return prev;
              return [...prev, { id: `rot-${Date.now()}`, type: "assistant", content: msg, timestamp: new Date(log.timestamp || Date.now()) }];
            });
          }
        });
        setApiStatus(ns);

      }

    } catch (e) { console.warn("fetchLogsIncremental:", e.message); }
  };

  const fetchMemory = async () => {
    const t = eff();
    if (!t) return;
    try {
      const res = await fetch(`${API_BASE_URL}/tasks/${t.task_id}/memory`, {
        headers: {
          ...authService.getAuthHeader()
        }
      });
      if (res.ok) {
        const data = await res.json();

        setMemory({ history: Array.isArray(data.history) ? data.history : [] });
      }
    } catch (_) {}
  };

  const saveMemory = async () => {
    const t = eff();
    if (!t) return;
    setSavingMemory(true);
    try {
      const data = JSON.parse(memoryDraft);
      const res = await fetch(`${API_BASE_URL}/tasks/${t.task_id}/memory`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...authService.getAuthHeader()
        },
        body: JSON.stringify(data),
      });

      if (res.ok) { setMemory(data); setShowMemoryModal(false); showNotification("Memory updated", "success"); }
      else throw new Error("Save failed");
    } catch (e) { showNotification(`Failed: ${e.message}`, "error"); }
    finally { setSavingMemory(false); }
  };

  // ── File Dialog ────────────────────────────────────────────────────────────
  const fetchDialogListing = async (path = "") => {
    if (!task) return;
    setFileDialogLoading(true);
    try {
      const params = new URLSearchParams({ path, recursive: "0", include_hidden: "1" });
      const res = await fetch(`${API_BASE_URL}/tasks/${task.task_id}/files?${params}`, {
        headers: {
          ...authService.getAuthHeader()
        }
      });

      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setFileDialogEntries((data.files || []).map(e => ({ name: e.name, path: e.path, type: e.type, size_bytes: e.size_bytes || 0 })));
      setFileDialogPath(path);
    } catch (_) { setFileDialogEntries([]); }
    finally { setFileDialogLoading(false); }
  };

  const handleDialogEntryClick = async (entry) => {
    if (entry.type === "dir") { await fetchDialogListing(entry.path); return; }
    try {
      const params = new URLSearchParams({ path: entry.path, max_bytes: "400000" });
      const res = await fetch(`${API_BASE_URL}/tasks/${task.task_id}/files/content?${params}`, {
        headers: {
          ...authService.getAuthHeader()
        }
      });

      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setFileContentPath(data.path || entry.path);
      setFileContent(data.content || "");
    } catch (_) { setFileContent("Failed to load file."); }
  };

  // ── Quick Actions: io8 + Gitea ─────────────────────────────────────────────
  const handleCreateIo8Project = async () => {
    const projectName = getProjectFolderName();
    if (!projectName) { showNotification("Folder name unavailable yet", "error"); return; }
    const io8Prompt = `process_user_prompt(userPrompt='create io8 project with project name "${projectName}", visibility "Public", backend "Spring Boot", database "MySQL", and frontend "Angular Clarity"')`;
    try {
      const res = await fetch(`${API_BASE_URL}/tasks/${task.task_id}/gemini/single`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authService.getAuthHeader()
        },
        body: JSON.stringify({ prompt: io8Prompt, agent_name: "developer" }),
      });

      if (res.ok) showNotification(`io8 project triggered: ${projectName}`, "success");
      else showNotification("io8 project creation failed", "error");
    } catch (_) { showNotification("io8 project creation failed", "error"); }
  };

  const handleCommitToGitea = async () => {
    const projectName = getProjectFolderName();
    if (!projectName) { showNotification("Folder name unavailable yet", "error"); return; }
    const gitPrompt = `process_user_prompt(userPrompt='run_shell_command(command="git init && git remote remove origin || true && git remote add origin http://risadmin_prod:adminprod1234@157.66.191.31:3000/risadmin_prod/${projectName}.git && git fetch origin main || true && git checkout -B main && git pull origin main --allow-unrelated-histories || true && git add . && (git diff --cached --quiet || git commit -m \\"Initial commit\\") && git push -u origin main", description="Push project to Gitea.")')`;
    try {
      const res = await fetch(`${API_BASE_URL}/tasks/${task.task_id}/gemini/single`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authService.getAuthHeader()
        },
        body: JSON.stringify({ prompt: gitPrompt, agent_name: "developer" }),
      });

      if (res.ok) showNotification(`Commit triggered: ${projectName}`, "success");
      else showNotification("Commit to Gitea failed", "error");
    } catch (_) { showNotification("Commit failed", "error"); }
  };

  // ── Effects ────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (task) {
      setChatHistory([{ id: `task-${task.task_id}`, type: "assistant", content: `Task "${task.prompt || task.user_prompt || "New Task"}" created and is now in progress.`, timestamp: new Date(task.created_at || Date.now()) }]);
      setShowRightPanel(false); // Hide right panel on new task start to keep UI clean
      logsBufferRef.current = []; lastSeqRef.current = 0; setVisibleLogs([]);
      fetchMonitorData(); fetchLogsIncremental(); fetchMemory();
    }
  }, [task]);

  // ── Project Artifact Persistence Effect ─────────────────────────────────────
  useEffect(() => {
    if (monitorData && monitorData.status === 'completed') {
      const projMsgId = `proj-${task?.task_id || monitorData.task_id}`;
      
      setChatHistory(prev => {
        // Prevent duplicate appending for this specific task
        const hasProjectCard = prev.some(m => m.id === projMsgId);
        if (hasProjectCard) return prev;
        
        return [...prev, {
          id: projMsgId,
          type: 'project_artifact',
          taskId: task?.task_id || monitorData.task_id,
          monitorData: monitorData,
          timestamp: new Date()
        }];
      });
    }
  }, [monitorData?.status, monitorData?.task_id, task?.task_id]);

  useEffect(() => {
    const load = async () => {
      if (!selectedChatId) return;
      try {
        setLoading(true);
        const res = await fetch(`${API_BASE_URL}/ai/chat/${selectedChatId}`, {
          headers: {
            ...authService.getAuthHeader()
          }
        });

        if (res.ok) {
          const data = await res.json();
          setChatHistory((data.messages || []).map((msg, idx) => ({
            id: `history-${selectedChatId}-${idx}`, type: msg.role === "user" ? "user" : "bot",
            content: msg.content, timestamp: new Date((msg.timestamp || Date.now() / 1000) * 1000),
          })));
          setMonitorData(null); setVisibleLogs([]);
          if (data.metadata?.task_id) setHistoricalTask({ task_id: data.metadata.task_id, status: data.metadata.status || "completed", prompt: data.metadata.prompt || data.title || "" });
          else setHistoricalTask(null);
        }
      } catch (e) { console.error(e); } finally { setLoading(false); }
    };
    load();
  }, [selectedChatId]);

  useEffect(() => {
    if (historicalTask && !task) { fetchMonitorData(); fetchMemory(); }
  }, [historicalTask?.task_id]);

  useEffect(() => {
    if (task && !selectedChatId) {
      fetchMonitorData(); fetchLogsIncremental();
      refreshIntervalRef.current = setInterval(() => {
        fetchLogsIncremental();
        if (!loading) fetchMonitorData();
      }, 1500);
      return () => clearInterval(refreshIntervalRef.current);
    }
  }, [task, loading, selectedChatId]);

  useEffect(() => {
    if (chatHistory.length > prevChatLenRef.current) {
      setTimeout(() => {
        if (chatContainerRef.current) {
          const sc = chatContainerRef.current.querySelector("[data-radix-scroll-area-viewport]") || chatContainerRef.current;
          sc.scrollTop = sc.scrollHeight;
        }
      }, 100);
    }
    prevChatLenRef.current = chatHistory.length;
  }, [chatHistory]);

  // ── Actions ────────────────────────────────────────────────────────────────
  const isFlfWorkflow = !!selectedWorkflow?.name?.toLowerCase().includes("flf");

  const handleSubmitMessage = async () => {
    const promptText = isFlfWorkflow && flfUrl.trim() && flfFolderName.trim()
      ? `First, clone the repository from ${flfUrl}. Then, analyze the field patterns in ${flfFolderName} using the Universal Field Analysis Context Guide`
      : userPrompt.trim();
    if (!promptText) return;
    setIsSubmitting(true);
    setChatHistory(prev => [...prev, { id: `user-${Date.now()}`, type: "user", content: promptText, timestamp: new Date() }]);
    try {
      if (jobProService.isJobProEnabled()) {
        const result = await jobProService.rerunWorkflow(task.task_id, promptText, selectedWorkflow?.id, undefined, {}, selectedProviderId === "auto" ? null : selectedProviderId);
        if (!result?.success) throw new Error(result?.error || "JobPro error");
        setChatHistory(prev => [...prev, { id: `ast-${Date.now()}`, type: "assistant", content: "Request queued via JobPro. Workflow updating shortly.", timestamp: new Date() }]);
      } else {
        const res = await fetch(`${API_BASE_URL}/tasks/${task.task_id}/reexecute`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...authService.getAuthHeader()
          },
          body: JSON.stringify({ user_prompt: promptText, workflow_id: selectedWorkflow?.id, llm_config_id: selectedProviderId === "auto" ? null : selectedProviderId }),
        });

        if (!res.ok) throw new Error("Failed to submit");
        setChatHistory(prev => [...prev, { id: `ast-${Date.now()}`, type: "assistant", content: "Modification submitted. Workflow continuing with your changes.", timestamp: new Date() }]);
      }
    } catch (err) {
      setChatHistory(prev => [...prev, { id: `err-${Date.now()}`, type: "error", content: `Error: ${err.message}`, timestamp: new Date() }]);
    } finally {
      setIsSubmitting(false); setUserPrompt(""); setFlfFolderName(""); setFlfUrl("");
    }
  };

  const handleResumeTask = async () => {
    if (!task) return;
    setIsResuming(true);
    try {
      const resumePrompt = isFlfWorkflow && flfUrl && flfFolderName
        ? `First, clone the repository from ${flfUrl}. Then, analyze the field patterns in ${flfFolderName} using the Universal Field Analysis Context Guide`
        : userPrompt.trim() || task.prompt || task.user_prompt || undefined;
      if (jobProService.isJobProEnabled()) {
        const result = await jobProService.resumeWorkflow(task.task_id, resumePrompt, selectedWorkflow?.id, null, selectedProviderId === "auto" ? null : selectedProviderId);
        if (!result?.success) throw new Error(result?.error || "JobPro resume error");
      } else {
        const res = await fetch(`${API_BASE_URL}/tasks/${task.task_id}/resume-workflow`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...authService.getAuthHeader()
          },
          body: JSON.stringify({ user_prompt: resumePrompt, workflow_id: selectedWorkflow?.id, llm_config_id: selectedProviderId === "auto" ? null : selectedProviderId }),
        });

        if (!res.ok) throw new Error("Failed to resume");
      }
      showNotification("Task resumed", "success");
      setChatHistory(prev => [...prev, { id: `ast-${Date.now()}`, type: "assistant", content: "Resume requested. Workflow continuing from current agent.", timestamp: new Date() }]);
      setUserPrompt(""); setFlfFolderName(""); setFlfUrl("");
      fetchMonitorData(); fetchMemory();
    } catch (err) { showNotification(`Resume failed: ${err.message}`, "error"); }
    finally { setIsResuming(false); }
  };

  const handleRestartTask = async () => {
    if (!task) return;
    try {
      const restartPrompt = userPrompt.trim() || task.prompt || task.user_prompt || "Restarting workflow";
      if (jobProService.isJobProEnabled()) {
        await jobProService.rerunWorkflow(task.task_id, restartPrompt, selectedWorkflow?.id, undefined, {}, selectedProviderId === "auto" ? null : selectedProviderId);
      } else {
        await fetch(`${API_BASE_URL}/tasks/${task.task_id}/reexecute`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...authService.getAuthHeader()
          },
          body: JSON.stringify({ user_prompt: restartPrompt, workflow_id: selectedWorkflow?.id, llm_config_id: selectedProviderId === "auto" ? null : selectedProviderId }),
        });

      }
      showNotification("Task restarted", "success");
      setUserPrompt(""); setFlfFolderName(""); setFlfUrl("");
      fetchMonitorData();
    } catch (err) { showNotification(`Restart failed: ${err.message}`, "error"); }
  };

  const handlePauseTask = async () => {
    if (!task) return;
    try {
      const res = await fetch(`${API_BASE_URL}/tasks/${task.task_id}/pause`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authService.getAuthHeader()
        }
      });

      if (!res.ok) throw new Error("Failed to pause");
      showNotification("Task paused", "success");
      fetchMonitorData();
    } catch (err) { showNotification(`Pause failed: ${err.message}`, "error"); }
  };

  const handleCancelTask = async () => {
    if (!task) return;
    if (!window.confirm("Are you sure you want to stop this task?")) return;
    try {
      const res = await fetch(`${API_BASE_URL}/tasks/${task.task_id}/cancel`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authService.getAuthHeader()
        }
      });

      if (!res.ok) throw new Error("Failed to cancel");
      showNotification("Task stopped", "success");
      fetchMonitorData();
    } catch (err) { showNotification(`Cancel failed: ${err.message}`, "error"); }
  };

  // ── Guard ──────────────────────────────────────────────────────────────────
  if (!task) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center animate-in fade-in">
          <div className="w-20 h-20 rounded-[2rem] bg-primary/10 flex items-center justify-center mx-auto mb-4 ring-1 ring-primary/20">
            <Bot className="w-10 h-10 text-primary/40" />
          </div>
          <h2 className="text-lg font-bold tracking-tight">SureAi Artifacts</h2>
          <p className="app-text-label mt-1">Select a task to open the workshop.</p>
        </div>
      </div>
    );
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full bg-background overflow-hidden font-sans">

      {/* ── Notification Toast ── */}
      {notification && (
        <div className="fixed top-6 right-6 z-[100] animate-in slide-in-from-right fade-in">
          <Alert className={`min-w-[300px] border shadow-2xl backdrop-blur-xl ${
            notification.type === "error"   ? "border-red-500/50 bg-red-500/10"   :
            notification.type === "success" ? "border-green-500/50 bg-green-500/10" :
            "border-primary/50 bg-primary/10"
          }`}>
            <AlertDescription className={`app-text-metadata ${
              notification.type === "error" ? "text-red-300" : notification.type === "success" ? "text-green-300" : "text-primary"
            }`}>
              {notification.message}
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* ── Main Layout ── */}
      <div className="flex flex-1 overflow-hidden relative">

        {/* ════════════════ LEFT PANEL ════════════════ */}
        <div className={`flex flex-col transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          showRightPanel ? "w-[40%] border-r border-border/50" : "w-full"
        } bg-card/5`}>

          {/* ── Header — Industrial Navigation ── */}
          <div className="h-20 flex items-center justify-between px-6 border-b border-border/40 bg-background-soft/60 backdrop-blur-3xl sticky top-0 z-50 flex-shrink-0">
            <div className="flex items-center gap-4 min-w-0">
              <Button variant="ghost" size="icon" onClick={onBack} className="rounded-2xl hover:bg-secondary/40 flex-shrink-0 h-11 w-11 border border-border/20 transition-all active:scale-90">
                <ChevronLeft className="w-5 h-5 text-muted-foreground/60" />
              </Button>
              <div className="min-w-0 space-y-0.5">
                <h3 className="app-text-label truncate max-w-[280px] text-foreground" title={task.prompt}>
                  {task.prompt || "New Task Session"}
                </h3>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  <span className="app-text-technical opacity-40">
                    TASK_ID: {task.task_id.slice(0, 12)}
                  </span>
                </div>
              </div>
            </div>

            {/* Header actions — Expert Controls */}
            <div className="flex items-center gap-3 flex-shrink-0">
              {/* Recent Tasks */}
              <Dialog open={showRecentTasks} onOpenChange={setShowRecentTasks}>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-2xl h-11 w-11 text-muted-foreground/40 hover:text-primary hover:bg-primary/5 transition-all" title="Sequence Registry">
                    <Clock className="w-5 h-5" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col bg-card border-border/60 rounded-[48px] shadow-2xl p-0 ring-1 ring-primary/10">
                  <DialogHeader className="px-10 pt-10 pb-6 border-b border-border/20 bg-background-soft/30">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-primary/10 rounded-2xl"><Clock className="w-6 h-6 text-primary" /></div>
                      <div>
                        <DialogTitle className="text-2xl font-bold text-foreground tracking-tight">Task History</DialogTitle>
                        <p className="app-text-metadata opacity-40">Review and resume previous sessions.</p>
                      </div>
                    </div>
                  </DialogHeader>
                  <ScrollArea className="flex-1 px-8 py-8">
                    {recentTasks && recentTasks.length > 0 ? (
                      <div className="space-y-4">
                        {recentTasks.map((recent) => {
                          const statusClass = STATUS_COLORS[recent.status] || STATUS_COLORS.pending;
                          return (
                            <button
                              key={recent.task_id}
                              onClick={() => { onSelectTask && onSelectTask(recent); setShowRecentTasks(false); }}
                              className={`w-full text-left p-6 rounded-[32px] border transition-all duration-500 hover:border-primary/40 hover:bg-primary/[0.02] group ${
                                selectedTaskId === recent.task_id ? "border-primary/60 bg-primary/[0.03] shadow-inner" : "border-border/40 bg-card"
                              }`}
                            >
                              <div className="flex items-center justify-between mb-3">
                                <span className={`app-text-technical px-4 py-1.5 rounded-full border ${statusClass}`}>
                                  {(recent.status || "pending").replace('_', ' ')}
                                </span>
                                <span className="app-text-technical opacity-40">
                                  {recent.created_at ? new Date(recent.created_at).toLocaleDateString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "N/A"}
                                </span>
                              </div>
                              <p className="app-text-label line-clamp-1 mb-2">
                                {recent.prompt || recent.user_prompt || "Untitled Task"}
                              </p>
                              <div className="flex items-center gap-2 opacity-20 group-hover:opacity-100 transition-opacity">
                                <div className="h-px flex-1 bg-border/40" />
                                <p className="app-text-technical opacity-20">
                                  {recent.task_id.slice(0, 16)}…
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-24 text-muted-foreground/20">
                        <Clock className="w-16 h-16 mb-4 opacity-10" />
                        <p className="app-text-metadata opacity-20">No history found</p>
                      </div>
                    )}
                  </ScrollArea>
                </DialogContent>
              </Dialog>

              {/* New Task */}
              <Button variant="ghost" size="icon" onClick={onBack} className="rounded-2xl h-11 w-11 text-muted-foreground/40 hover:text-primary hover:bg-primary/5 transition-all" title="New Sequence">
                <Plus className="w-5 h-5" />
              </Button>

              {/* Toggle artifact panel */}
              {!showRightPanel && (
                <Button variant="outline" size="sm" onClick={() => setShowRightPanel(true)} className="rounded-2xl h-10 app-text-metadata px-6 gap-3 border-border/60 bg-card shadow-sm hover:border-primary/40 hover:text-primary transition-all">
                  <Eye className="w-3.5 h-3.5" /> Workspace
                </Button>
              )}
            </div>
          </div>

          {/* ── Messages — Neural Command Thread ── */}
          <div ref={chatContainerRef} className="flex-1 overflow-y-auto custom-scrollbar px-6 py-10">
            <div className="max-w-3xl mx-auto space-y-10 pb-12">
              {chatHistory.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-32 text-center space-y-8 animate-in fade-in zoom-in-95 duration-1000">
                  <div className="w-24 h-24 rounded-[40px] bg-primary/5 flex items-center justify-center mb-4 ring-1 ring-primary/10 shadow-inner">
                    <Bot className="w-12 h-12 text-primary opacity-40 animate-pulse" />
                  </div>
                  <div className="space-y-3">
                    <h1 className="text-4xl font-bold tracking-tighter text-foreground uppercase">Project Workspace</h1>
                    <p className="app-text-label opacity-40 max-w-[320px] mx-auto text-center">
                      Start a task to begin the automated workflow. Your project progress will appear here as it develops.
                    </p>
                  </div>
                </div>
              ) : (
                chatHistory.map((msg, idx) => (
                  <ChatMessage 
                    key={msg.id || idx} 
                    message={msg} 
                    onOpenWorkspace={() => setShowRightPanel(true)}
                  />
                ))
              )}
              
              {/* Action Feed — visible for all task states: active, completed, failed */}
              {monitorData && (
                <InlineTaskProgress monitorData={monitorData} logs={visibleLogs} />
              )}

              
              <div ref={chatEndRef} />
            </div>
          </div>

          {/* ════════ BOTTOM CONTROLS — Industrial Orchestration ════════ */}
          <div className="flex-shrink-0 bg-background/80 backdrop-blur-3xl border-t border-border/40 relative z-20">
            
            {/* ── Selection Parameters (Integrated Minimalism) ── */}
            <div className="px-6 py-3 flex flex-wrap items-center justify-center gap-4 max-w-5xl mx-auto border-b border-border/10 bg-background-soft/30">
              <WorkflowSelector
                onWorkflowSelect={onWorkflowSelect}
                selectedWorkflow={selectedWorkflow}
                agents={agents}
                minimal={true}
                selectedWorkflowSequence={selectedWorkflowSeq}
                onWorkflowSequenceChange={setSelectedWorkflowSeq}
              />

              <div className="h-4 w-px bg-border/20 mx-2" />

              <ProviderModelSelector
                providers={providers}
                selectedProviderId={selectedProviderId}
                onProviderChange={onProviderChange}
                isLoading={isLoadingProviders}
                minimal={true}
              />

              {isFlfWorkflow && (
                <div className="flex items-center gap-3 px-4 h-9 bg-primary/5 border border-primary/20 rounded-full animate-in zoom-in-95 group transition-all hover:bg-primary/10">
                  <span className="app-text-technical text-primary">Active Project</span>
                  <div className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-sm shadow-primary/40" />
                </div>
              )}
            </div>

            {/* ── Compact Execution Bar (Only when active) ── */}
            {isTaskActive && (
              <div className="px-6 py-3 flex items-center justify-between border-b border-primary/10 bg-primary/5 backdrop-blur-xl animate-in slide-in-from-bottom-2">
                <div className="w-full max-w-4xl mx-auto flex items-center justify-between">
                  <div className="flex items-center gap-5">
                    <div className="relative">
                      <div className="w-3.5 h-3.5 rounded-full bg-primary animate-ping absolute inset-0 opacity-40" />
                      <div className="w-3.5 h-3.5 rounded-full bg-primary relative border border-primary/40 shadow-sm" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="app-text-metadata text-primary/40">Workflow Active</p>
                      <p className="app-text-label truncate max-w-[200px]">{monitorData?.current_agent || "Processing..."}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Button
                      variant="solid" size="sm"
                      onClick={currentTaskStatus === "paused" ? handleResumeTask : handlePauseTask}
                      className={`h-11 px-7 rounded-2xl app-text-metadata transition-all shadow-2xl active:scale-95 hover:scale-105 border border-white/10 ${
                        currentTaskStatus === "paused" ? "bg-emerald-500 text-white shadow-emerald-500/20" : "bg-orange-500 text-white shadow-orange-500/20"
                      }`}
                    >
                      {currentTaskStatus === "paused" ? (
                        <><Play className="w-4 h-4 mr-2.5" /> Resume Task</>
                      ) : (
                        <><Activity className="w-4 h-4 mr-2.5" /> Pause Task</>
                      )}
                    </Button>
                    <Button
                      variant="ghost" size="icon"
                      onClick={handleCancelTask}
                      className="h-11 w-11 rounded-2xl border border-red-500/20 text-red-500/40 hover:text-red-500 hover:bg-red-500/5 transition-all shadow-sm active:scale-90"
                      title="Abort Sequence"
                    >
                      <X className="w-5 h-5" />
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* 4. Input Pill — Industrial Precision */}
            <div className="px-6 pb-4 w-full max-w-5xl mx-auto mt-6">
              <div className="bg-card border border-border/60 rounded-[32px] shadow-2xl p-2 relative group focus-within:border-primary/40 focus-within:shadow-primary/5 transition-all duration-500">
                <div className="absolute inset-0 bg-gradient-to-b from-primary/[0.02] to-transparent rounded-[32px] pointer-events-none" />
                <div className="flex items-end gap-3 px-4 relative z-10">
                  <Textarea
                    value={userPrompt}
                    onChange={(e) => setUserPrompt(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmitMessage(); } }}
                    placeholder="Ask a question or provide new instructions..."
                    className="flex-1 bg-transparent border-none focus-visible:ring-0 min-h-[56px] max-h-48 resize-none py-5 text-[15px] placeholder:text-muted-foreground/20 font-semibold tracking-tight text-foreground leading-[1.6] scrollbar-hide"
                  />
                  <Button
                    onClick={handleSubmitMessage}
                    disabled={(!userPrompt.trim() && !(isFlfWorkflow && flfUrl && flfFolderName)) || isSubmitting}
                    size="icon"
                    className="mb-2.5 rounded-2xl w-12 h-12 flex-shrink-0 bg-primary text-primary-foreground shadow-2xl shadow-primary/20 hover:scale-105 active:scale-95 transition-all border border-primary/20 group-hover:shadow-primary/30"
                  >
                    <Send className="w-5 h-5 ml-0.5" />
                  </Button>
                </div>
              </div>
            </div>

            {/* 5. Primary actions — Industrial Controls */}
            <div className="px-6 pb-6 flex items-center gap-3 w-full max-w-5xl mx-auto">
              {!isTaskActive && (
                <>
                  <Button
                    variant="outline" onClick={handleResumeTask} disabled={isResuming}
                    className="flex-1 rounded-2xl h-12 app-text-metadata gap-3 border-border/60 bg-card hover:border-primary/40 hover:text-primary transition-all shadow-sm active:scale-95"
                  >
                    {isResuming ? <><RefreshCw className="w-4 h-4 animate-spin" /> Resuming...</> : <><Play className="w-4 h-4" /> Resume Task</>}
                  </Button>
                  <Button
                    variant="ghost" onClick={handleRestartTask}
                    className="flex-1 rounded-2xl h-12 app-text-metadata gap-3 text-muted-foreground/40 hover:text-foreground hover:bg-secondary/40 transition-all active:scale-95"
                  >
                    <RotateCcw className="w-4 h-4" /> Restart Task
                  </Button>
                </>
              )}

              {/* Attach files */}
              <Button
                variant="ghost" size="icon" onClick={() => fileInputRef.current?.click()}
                className="h-12 w-12 rounded-2xl bg-secondary/40 border border-border/20 text-muted-foreground/40 hover:text-primary hover:bg-primary/5 transition-all shadow-sm active:scale-90" title="Link Artifacts"
              >
                <Upload className="w-5 h-5" />
              </Button>
              <input ref={fileInputRef} type="file" multiple onChange={(e) => onFileSelect && onFileSelect(e.target.files)} className="sr-only" />

              {/* File browser */}
              <Button
                variant="ghost" size="icon"
                onClick={() => { setShowFileDialog(true); setFileContent(""); setFileContentPath(""); fetchDialogListing(""); }}
                className="h-12 w-12 rounded-2xl bg-secondary/40 border border-border/20 text-muted-foreground/40 hover:text-primary hover:bg-primary/5 transition-all shadow-sm active:scale-90" title="Browse Thread Files"
              >
                <FolderOpen className="w-5 h-5" />
              </Button>

              {/* View/Edit Memory */}
              <Button
                variant="ghost" size="icon"
                onClick={() => { setMemoryDraft(JSON.stringify({ history: memory.history }, null, 2)); setShowMemoryModal(true); }}
                className="h-12 w-12 rounded-2xl bg-secondary/40 border border-border/20 text-muted-foreground/40 hover:text-primary hover:bg-primary/5 transition-all shadow-sm active:scale-90" title="Project Context"
              >
                <FileText className="w-5 h-5" />
              </Button>
              
              <div className="h-6 w-px bg-border/20 mx-1" />

              {/* Extended Integration Actions */}
              {task && !isTaskActive && (
                <div className="flex gap-2">
                  <Button
                    variant="outline" size="sm" onClick={handleCreateIo8Project}
                    className="rounded-2xl h-12 app-text-technical px-5 border-violet-500/20 bg-violet-500/5 text-violet-500 hover:bg-violet-500/10 transition-all shadow-sm active:scale-95"
                  >
                    <Package className="w-4 h-4 mr-2 text-violet-500/40" /> io8
                  </Button>
                  <Button
                    variant="outline" size="sm" onClick={handleCommitToGitea}
                    className="rounded-2xl h-12 app-text-technical px-5 border-orange-500/20 bg-orange-500/5 text-orange-500 hover:bg-orange-500/10 transition-all shadow-sm active:scale-95"
                  >
                    <GitBranch className="w-4 h-4 mr-2 text-orange-500/40" /> Gitea
                  </Button>
                </div>
              )}
            </div>

            {/* 7. API Status — Industrial Safety Warnings */}
            {(apiStatus.quotaExhausted || apiStatus.noKeysAvailable || apiStatus.keyRotation) && (
              <div className="px-6 pb-4 space-y-2 max-w-5xl mx-auto">
                {apiStatus.noKeysAvailable && (
                  <div className="p-3.5 rounded-2xl border border-red-500/40 bg-red-500/5 app-text-technical text-red-500 flex items-center gap-3 shadow-inner">
                    <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse flex-shrink-0" />
                    API Quota Limit — All keys depleted. Provide new credentials.
                  </div>
                )}
                {!apiStatus.noKeysAvailable && apiStatus.quotaExhausted && (
                  <div className="p-3.5 rounded-2xl border border-amber-500/40 bg-amber-500/5 app-text-technical text-amber-600 flex items-center gap-3 shadow-inner">
                    <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse flex-shrink-0" />
                    Rate Limit — Hot-swapping credentials. This may cause delays.
                  </div>
                )}
                {apiStatus.keyRotation && !apiStatus.noKeysAvailable && (
                  <div className="p-3.5 rounded-2xl border border-primary/30 bg-primary/5 app-text-technical text-primary flex items-center gap-3 shadow-inner">
                    <RefreshCw className="w-4 h-4 animate-spin flex-shrink-0 text-primary/60" />
                    Key Rotation — Updating API access keys. Process continues.
                  </div>
                )}
              </div>
            )}

            {/* 8. Transport Links — Public Access Hub */}
            {frontendUrl && (
              <div className="px-6 pb-4 max-w-5xl mx-auto">
                <div className="p-4 rounded-[28px] border border-emerald-500/30 bg-emerald-500/[0.03] flex items-center justify-between gap-6 shadow-inner animate-in slide-in-from-right-4 transition-all hover:bg-emerald-500/[0.05]">
                  <div className="flex items-center gap-5 min-w-0">
                    <div className="p-2.5 bg-emerald-500/10 rounded-2xl"><ExternalLink className="w-5 h-5 text-emerald-500" /></div>
                    <div className="min-w-0 space-y-0.5">
                      <p className="app-text-metadata text-emerald-500/60">App Preview Live</p>
                      <a href={frontendUrl} target="_blank" rel="noreferrer" className="app-text-label text-emerald-600 underline truncate block hover:text-emerald-700 transition-colors">
                        {frontendUrl}
                      </a>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <Button size="sm" variant="ghost" onClick={() => window.open(frontendUrl, "_blank")} className="h-10 px-4 rounded-xl text-[10px] font-semibold uppercase tracking-wider text-emerald-600 hover:bg-emerald-500/10">
                      Open
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => navigator.clipboard.writeText(frontendUrl).then(() => showNotification("Link copied!", "success"))} className="h-10 px-4 rounded-xl text-[10px] font-semibold uppercase tracking-wider text-emerald-600 hover:bg-emerald-500/10">
                      Copy
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* 9. Status bar */}
            <div className="px-4 pb-3 flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground/50 font-semibold flex items-center gap-1.5 uppercase tracking-tighter">
                <Activity className={`w-3 h-3 ${isSubmitting ? "animate-pulse text-primary" : ""}`} />
                {isSubmitting ? "Processing…" : "Ready"}
              </span>
              <Badge variant="outline" className="text-[9px] h-5 border-border/50 bg-muted/20 text-muted-foreground uppercase">V3.2</Badge>
            </div>
          </div>
        </div>

        {/* ════════════════ RIGHT PANEL: Artifact Workshop ════════════════ */}
        <div className={`artifact-container ${showRightPanel ? "open" : ""} ${isMaximized ? "maximized" : ""}`}>
          <SubworkflowSlider
            workflow={{
              name: selectedWorkflow?.name || "Task Execution",
              description: task.prompt || task.user_prompt || "Analyzing requirements…",
              agent_sequence: monitorData?.workflow_sequence || normalizeSequence(selectedWorkflow?.agent_sequence) || [],
            }}
            agents={agents || {}}
            currentStatus={monitorData?.status || task.status}
            currentAgent={monitorData?.current_agent}
            completedAgents={monitorData?.completed_agents || []}
            taskId={task?.task_id}
            tokenCounts={tokenCounts}
            visibleLogs={visibleLogs}
            autoScrollLogs={autoScrollLogs}
            setAutoScrollLogs={setAutoScrollLogs}
            onClose={() => setShowRightPanel(false)}
            onResume={handleResumeTask}
            onRestart={handleRestartTask}
            isMaximized={isMaximized}
            onToggleMaximize={() => setIsMaximized(!isMaximized)}
            currentSteps={monitorData?.current_steps || []}
            onAction={(actionType) => {
              if (actionType === 'io8') handleCreateIo8Project();
              if (actionType === 'git') handleCommitToGitea();
            }}
          />
        </div>
      </div>

      {/* ════════ FILE BROWSER DIALOG — Artifact Lattice ════════ */}
      {showFileDialog && (
        <div className="fixed inset-0 bg-background/60 backdrop-blur-2xl flex items-center justify-center z-[120] p-6 animate-in fade-in zoom-in-95 duration-500">
          <div className="bg-card border border-border/60 rounded-[48px] w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] ring-1 ring-primary/10 transition-all">
            {/* Header */}
            <div className="px-10 py-7 border-b border-border/30 bg-background-soft/40 flex items-center justify-between">
              <div className="flex items-center gap-6">
                <div className="p-3.5 rounded-2xl bg-primary/10 shadow-inner border border-primary/20"><FolderOpen className="w-6 h-6 text-primary" /></div>
                <div>
                  <h3 className="font-semibold text-2xl tracking-tight text-foreground uppercase">Project Files</h3>
                  <p className="app-text-technical opacity-40 mt-0.5">{fileDialogPath || "Root"}</p>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={() => { setShowFileDialog(false); setFileContent(""); setFileContentPath(""); }} className="rounded-2xl h-12 w-12 hover:bg-secondary/60 border border-border/20 transition-all active:scale-90">
                <X className="w-6 h-6 text-muted-foreground/40" />
              </Button>
            </div>

            <div className="flex flex-1 overflow-hidden">
              {/* File list */}
              <div className="w-64 border-r border-border/30 flex flex-col">
                {fileDialogPath && (
                  <button
                    onClick={() => { const parts = fileDialogPath.split("/").filter(Boolean); parts.pop(); fetchDialogListing(parts.join("/")); }}
                    className="flex items-center gap-2 px-4 py-2 app-text-metadata text-muted-foreground hover:bg-muted/20 border-b border-border/20"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> <Home className="w-3.5 h-3.5" /> Back
                  </button>
                )}
                <ScrollArea className="flex-1">
                  {fileDialogLoading ? (
                    <div className="flex items-center justify-center py-12 text-muted-foreground">
                      <RefreshCw className="w-5 h-5 animate-spin" />
                    </div>
                  ) : fileDialogEntries.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground/40">
                      <Folder className="w-10 h-10 mb-2" />
                      <p className="app-text-metadata">Empty folder</p>
                    </div>
                  ) : (
                    <div className="p-2 space-y-0.5">
                      {fileDialogEntries.map((entry) => (
                        <button
                          key={entry.path}
                          onClick={() => handleDialogEntryClick(entry)}
                          className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left text-xs hover:bg-muted/30 transition-colors ${fileContentPath === entry.path ? "bg-primary/10 text-primary" : "text-foreground/80"}`}
                        >
                          {entry.type === "dir"
                            ? <FolderOpen className="w-3.5 h-3.5 text-yellow-400 flex-shrink-0" />
                            : <FileText className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
                          }
                          <span className="truncate">{entry.name}</span>
                          {entry.type === "dir" && <ChevronRight className="w-3 h-3 ml-auto text-muted-foreground/40 flex-shrink-0" />}
                        </button>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </div>

              {/* File content */}
              <div className="flex-1 flex flex-col bg-black/30">
                {fileContent ? (
                  <>
                    <div className="px-4 py-2 border-b border-border/20 flex items-center justify-between">
                      <span className="text-[10px] text-muted-foreground font-mono truncate">{fileContentPath}</span>
                      <Button size="sm" variant="ghost" onClick={() => navigator.clipboard.writeText(fileContent).then(() => showNotification("Copied!", "success"))} className="h-6 text-[9px] rounded-lg text-muted-foreground hover:text-foreground">
                        Copy
                      </Button>
                    </div>
                    <ScrollArea className="flex-1 p-4">
                      <pre className="app-text-technical opacity-80 whitespace-pre-wrap leading-relaxed">{fileContent}</pre>
                    </ScrollArea>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-muted-foreground/30">
                    <FileText className="w-12 h-12 mb-3" />
                    <p className="app-text-label">Select a file to view</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ════════ MEMORY MODAL — Neural Context Manifest ════════ */}
      {showMemoryModal && (
        <div className="fixed inset-0 bg-background/60 backdrop-blur-2xl flex items-center justify-center z-[110] p-6 animate-in fade-in zoom-in-95 duration-500">
          <div className="bg-card border border-border/60 rounded-[48px] w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] ring-1 ring-primary/10 transition-all">
            <div className="p-10 border-b border-border/30 flex items-center justify-between bg-background-soft/40">
              <div className="flex items-center gap-6">
                <div className="p-3.5 rounded-2xl bg-primary/10 shadow-inner border border-primary/20"><Activity className="w-7 h-7 text-primary" /></div>
                <div>
                  <h3 className="text-2xl font-semibold text-foreground uppercase tracking-tight">System Context</h3>
                  <p className="app-text-metadata opacity-40 mt-1">Modify the background context for this task.</p>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setShowMemoryModal(false)} className="rounded-2xl h-12 w-12 hover:bg-secondary/60 border border-border/20 transition-all active:scale-90">
                <X className="w-6 h-6 text-muted-foreground/40" />
              </Button>
            </div>
            <div className="p-10 flex-1 overflow-hidden bg-background-soft/[0.02]">
              <Textarea
                className="w-full h-full min-h-[400px] bg-background border-border/60 rounded-[32px] font-mono text-[12px] focus-visible:ring-1 focus-visible:ring-primary/10 p-8 leading-relaxed custom-scrollbar shadow-inner text-foreground/80 font-semibold"
                value={memoryDraft}
                onChange={(e) => setMemoryDraft(e.target.value)}
              />
            </div>
            <div className="p-8 bg-background-soft/40 border-t border-border/20 flex items-center justify-end gap-5">
              <Button variant="ghost" onClick={() => setMemoryDraft(JSON.stringify({ history: memory.history }, null, 2))} className="rounded-2xl px-8 h-12 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/40 hover:text-foreground transition-all">Reset</Button>
              <Button onClick={saveMemory} disabled={savingMemory} className="min-w-[180px] h-12 rounded-2xl bg-primary text-primary-foreground font-semibold text-[10px] uppercase tracking-wider shadow-2xl shadow-primary/20 active:scale-95 transition-all hover:scale-105 border border-primary/20">
                {savingMemory ? "Saving..." : "Save Context"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatInterface;

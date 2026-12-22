import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { Button } from './ui/button';
import { ScrollArea } from './ui/scroll-area';
import {
  Activity, Play, Pause, X, Download, RefreshCw, Terminal,
  LayoutDashboard, Globe, FileSearch, AlertCircle, Trash2,
  ChevronRight, Box, History, Settings
} from 'lucide-react';
import jobProService from '../services/jobProService.js';
import { API_BASE_URL, getApiUrl } from '../config/environment';
import SubworkflowSlider from './SubworkflowSlider';
import authService from '../services/authService';

const TaskMonitor = ({ task, onRefresh }) => {
  const [monitorData, setMonitorData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [autoScrollLogs, setAutoScrollLogs] = useState(true);
  const [visibleLogs, setVisibleLogs] = useState([]);
  const logsEndRef = useRef(null);
  const refreshIntervalRef = useRef(null);
  const lastLogsKeyRef = useRef('');
  const [geminiError, setGeminiError] = useState(null);
  const [frontendUrl, setFrontendUrl] = useState('');
  const [rePrompt, setRePrompt] = useState('');
  const [workflows, setWorkflows] = useState([]);
  const [selectedWorkflowId, setSelectedWorkflowId] = useState('');
  const [memory, setMemory] = useState({ history: [] });
  const [currentWorkflow, setCurrentWorkflow] = useState(null);
  const [showMemoryModal, setShowMemoryModal] = useState(false);
  const [memoryDraft, setMemoryDraft] = useState('');
  const [savingMemory, setSavingMemory] = useState(false);
  const [creatingShare, setCreatingShare] = useState(false);
  const [shareError, setShareError] = useState(null);
  const [resumingWorkflow, setResumingWorkflow] = useState(false);
  const [resumeError, setResumeError] = useState(null);
  const [canResume, setCanResume] = useState(false);
  const [resumeInfo, setResumeInfo] = useState(null);
  const [immediateStatus, setImmediateStatus] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [rerunPending, setRerunPending] = useState(false);
  const [keyRotationStatus, setKeyRotationStatus] = useState(null);

  // Preserve original full workflow sequence and cumulative completed agents
  const originalWorkflowSequenceRef = useRef([]);
  const cumulativeCompletedAgentsRef = useRef(new Set());

  // Resume lock/debounce to prevent multiple rapid resume calls
  const resumeLockRef = useRef(false);
  const lastResumeAtRef = useRef(0);

  const withResumeLock = async (fn) => {
    const now = Date.now();
    if (now - (lastResumeAtRef.current || 0) < 10000) return;
    if (resumeLockRef.current) return;
    resumeLockRef.current = true;
    lastResumeAtRef.current = now;
    try {
      await fn();
    } finally {
      setTimeout(() => {
        resumeLockRef.current = false;
      }, 1000);
    }
  };

  const resetWorkflowSequence = () => {
    originalWorkflowSequenceRef.current = [];
    cumulativeCompletedAgentsRef.current.clear();
    fetchMonitorData();
  };

  const fetchMonitorData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/tasks/${task.task_id}/monitor`, {
        headers: authService.getAuthHeader()
      });
      if (!response.ok) throw new Error('Failed to fetch monitor data');
      const data = await response.json();

      const normalizedSequence = Array.isArray(data.workflow_sequence)
        ? data.workflow_sequence
        : (typeof data.workflow_sequence === 'string'
          ? (() => { try { return JSON.parse(data.workflow_sequence); } catch { return []; } })()
          : []);

      const completedForDisplay = Array.isArray(data.completed_agents) ? data.completed_agents : [];
      let displaySequence = [...normalizedSequence];
      if (completedForDisplay.length > 0) {
        const combined = [...completedForDisplay, ...normalizedSequence];
        const seen = new Set();
        displaySequence = combined.filter(a => {
          if (!a) return false;
          if (seen.has(a)) return false;
          seen.add(a);
          return true;
        });
      }
      data.workflow_sequence = displaySequence;

      if (Array.isArray(displaySequence) && displaySequence.length > 0) {
        if (data.status === 'in_progress' &&
          immediateStatus === 'in_progress' &&
          originalWorkflowSequenceRef.current.length > 0) {
          const isNewExecution = data.current_agent === 'Starting re-execution...' ||
            data.current_agent === 'Resuming workflow...' ||
            (data.completed_agents && data.completed_agents.length === 0);
          if (isNewExecution) {
            if (data.current_agent === 'Starting re-execution...') {
              originalWorkflowSequenceRef.current = [...displaySequence];
              cumulativeCompletedAgentsRef.current.clear();
            }
          }
        } else if (originalWorkflowSequenceRef.current.length === 0) {
          originalWorkflowSequenceRef.current = [...displaySequence];
        } else {
          const currentSeq = originalWorkflowSequenceRef.current;
          const newSeq = displaySequence;
          if (currentSeq.length !== newSeq.length ||
            !currentSeq.every((agent, index) => agent === newSeq[index])) {
            const isResumeSlice = newSeq.length < currentSeq.length &&
              newSeq.every(agent => currentSeq.includes(agent));
            if (!isResumeSlice) {
              originalWorkflowSequenceRef.current = [...newSeq];
              cumulativeCompletedAgentsRef.current.clear();
            }
          }
        }
      }

      const completedFromApi = Array.isArray(data.completed_agents) ? data.completed_agents : [];
      if (completedFromApi.length > 0) {
        for (const a of completedFromApi) cumulativeCompletedAgentsRef.current.add(a);
      }

      const logs = Array.isArray(data.cli_logs) ? data.cli_logs : [];
      const last = logs.length ? logs[logs.length - 1] : null;
      const newKey = `${logs.length}|${last?.timestamp ?? ''}|${last?.level ?? ''}|${last?.message ?? ''}`;
      if (newKey !== lastLogsKeyRef.current) {
        lastLogsKeyRef.current = newKey;
        setVisibleLogs(data.cli_logs || []);
      }

      setMonitorData(data);
      setImmediateStatus(data.status);

      const candidateErr = extractGeminiError(data.cli_logs);
      setGeminiError(candidateErr);

      const rotation = detectKeyRotation(data.cli_logs);
      setKeyRotationStatus(rotation);

      if (typeof data.frontend_url === 'string' && data.frontend_url.startsWith('http')) {
        setFrontendUrl(data.frontend_url);
      }

      if (data.workflow_id && workflows.length > 0) {
        const workflow = workflows.find(w => w.id === data.workflow_id);
        if (workflow) setCurrentWorkflow(workflow);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchMemory = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/tasks/${task.task_id}/memory`, {
        headers: authService.getAuthHeader()
      });
      if (res.ok) {
        const data = await res.json();
        setMemory({ history: Array.isArray(data.history) ? data.history : [] });
      }
    } catch (e) { }
  };

  const checkCanResume = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/tasks/${task.task_id}/can-resume`, {
        headers: authService.getAuthHeader()
      });
      if (res.ok) {
        const data = await res.json();
        setCanResume(data.can_resume);
        setResumeInfo(data);
      }
    } catch (e) {
      setCanResume(false);
    }
  };

  const saveMemory = async () => {
    try {
      setSavingMemory(true);
      const parsed = JSON.parse(memoryDraft);
      const res = await fetch(`${API_BASE_URL}/tasks/${task.task_id}/memory`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authService.getAuthHeader() },
        body: JSON.stringify({ history: parsed.history || [] })
      });
      if (!res.ok) throw new Error('Failed to save memory');
      setShowMemoryModal(false);
      fetchMemory();
    } catch (e) {
      alert(e.message || 'Failed to save memory');
    } finally {
      setSavingMemory(false);
    }
  };

  const scrollToBottom = () => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const extractGeminiError = (logs) => {
    if (!Array.isArray(logs)) return null;
    for (let i = logs.length - 1; i >= 0; i--) {
      const msg = (logs[i]?.message || '').toLowerCase();
      if (msg.includes('quota_exhausted_rotated') || msg.includes('key rotated due to quota exhaustion')) {
        return { code: 'quota_exhausted_rotated', message: 'Key rotated due to quota exhaustion. Auto-resuming...' };
      }
      if (msg.includes('apierror') || msg.includes('status: 429') || msg.includes('resource_exhausted')) {
        return { code: '429', message: 'Gemini API quota exceeded. Switching keys or waiting for reset.' };
      }
    }
    return null;
  };

  const detectKeyRotation = (logs) => {
    if (!Array.isArray(logs)) return null;
    for (let i = logs.length - 1; i >= 0; i--) {
      const msg = logs[i]?.message || '';
      if (msg.includes('API key rotated') || msg.includes('Restarting Gemini CLI') || msg.includes('Rotated to API key')) {
        return { type: 'rotation', message: msg };
      }
    }
    return null;
  };

  useEffect(() => {
    fetchMonitorData();
    fetchMemory();
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/workflows`, {
          headers: authService.getAuthHeader()
        });
        if (res.ok) {
          const data = await res.json();
          setWorkflows(Array.isArray(data.workflows) ? data.workflows : []);
        }
      } catch (e) { }
    })();
  }, [task.task_id]);

  useEffect(() => {
    if (geminiError) checkCanResume();
    else setCanResume(false);
  }, [geminiError]);

  useEffect(() => {
    const status = monitorData?.status || task.status;
    const isTerminal = ['completed', 'failed', 'cancelled', 'paused'].includes(status);
    if (autoRefresh && status === 'in_progress' && !isTerminal) {
      if (!refreshIntervalRef.current) {
        refreshIntervalRef.current = setInterval(() => { fetchMonitorData(); fetchMemory(); }, 2000);
      }
    } else {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
        refreshIntervalRef.current = null;
      }
    }
    return () => clearInterval(refreshIntervalRef.current);
  }, [autoRefresh, monitorData?.status, task.status]);

  useEffect(() => {
    if (autoScrollLogs) scrollToBottom();
  }, [visibleLogs, autoScrollLogs]);

  const currentStatus = immediateStatus || monitorData?.status || task.status;
  const fullWorkflowSequence = originalWorkflowSequenceRef.current.length > 0 ? originalWorkflowSequenceRef.current : (monitorData?.workflow_sequence || []);

  const cumulativeCompletedAgents = (() => {
    const apiCompleted = Array.isArray(monitorData?.completed_agents) ? monitorData.completed_agents : [];
    const set = new Set(cumulativeCompletedAgentsRef.current);
    for (const a of apiCompleted) set.add(a);
    const seqSet = new Set(fullWorkflowSequence || []);
    return Array.from(set).filter(a => seqSet.has(a));
  })();

  const overallProgressPct = (() => {
    const total = fullWorkflowSequence.length || 0;
    if (!total) return 0;
    const done = Math.min(cumulativeCompletedAgents.length, total);
    return Math.max(0, Math.min(100, Math.round((done / total) * 100)));
  })();

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'bg-emerald-500';
      case 'in_progress': return 'bg-blue-500';
      case 'failed': return 'bg-rose-500';
      case 'cancelled': return 'bg-amber-500';
      case 'paused': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed': return <Activity className="w-4 h-4" />;
      case 'in_progress': return <RefreshCw className="w-4 h-4 animate-spin" />;
      case 'failed': return <AlertCircle className="w-4 h-4" />;
      default: return <Box className="w-4 h-4 opacity-50" />;
    }
  };

  const handleRerun = async () => {
    if (!rePrompt?.trim()) return;
    try {
      setImmediateStatus('in_progress');
      setRerunPending(true);
      await fetch(`${API_BASE_URL}/tasks/${task.task_id}/cancel`, { 
        method: 'POST',
        headers: authService.getAuthHeader() 
      });
      const wfSeq = monitorData?.workflow_sequence || undefined;
      const wfId = selectedWorkflowId || undefined;

      if (jobProService.isJobProEnabled()) {
        await jobProService.rerunWorkflow(task.task_id, rePrompt, wfId, wfSeq);
      } else {
        const body = { user_prompt: rePrompt };
        if (wfId) body.workflow_id = wfId;
        if (wfSeq) body.workflow_sequence = wfSeq;
        await fetch(`${API_BASE_URL}/tasks/${task.task_id}/reexecute`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authService.getAuthHeader() },
          body: JSON.stringify(body)
        });
      }
      setRePrompt('');
      onRefresh && onRefresh();
      fetchMonitorData();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleResume = async () => {
    await withResumeLock(async () => {
      try {
        setResumingWorkflow(true);
        await fetch(`${API_BASE_URL}/tasks/${task.task_id}/cancel`, { 
          method: 'POST',
          headers: authService.getAuthHeader()
        });
        const wfSeq = monitorData?.workflow_sequence || undefined;
        const wfId = selectedWorkflowId || undefined;

        if (jobProService.isJobProEnabled()) {
          await jobProService.resumeWorkflow(task.task_id, rePrompt || undefined, wfId, wfSeq);
        } else {
          await fetch(`${API_BASE_URL}/tasks/${task.task_id}/resume-workflow`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...authService.getAuthHeader() },
            body: JSON.stringify({ user_prompt: rePrompt || undefined, workflow_id: wfId, workflow_sequence: wfSeq })
          });
        }
        setImmediateStatus('in_progress');
        fetchMonitorData();
      } catch (e) {
        setResumeError(e.message);
      } finally {
        setResumingWorkflow(false);
      }
    });
  };

  const handleCreateShare = async () => {
    try {
      setCreatingShare(true);
      const res = await fetch(`${API_BASE_URL}/tasks/${task.task_id}/deploy/auto-share`, { 
        method: 'POST',
        headers: authService.getAuthHeader()
      });
      if (res.ok) {
        const d = await res.json();
        if (d.frontend_url) setFrontendUrl(d.frontend_url);
      }
    } catch (e) { } finally { setCreatingShare(false); }
  };

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden font-sans">

      {/* Prime Header */}
      <div className="px-8 py-5 border-b border-border/10 bg-card/80 backdrop-blur-xl shadow-sm relative z-20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className={`p-3 rounded-xl ${getStatusColor(currentStatus)} bg-opacity-10 shadow-inner flex items-center justify-center`}>
              {getStatusIcon(currentStatus)}
            </div>
            <div>
              <div className="flex items-center gap-3 mb-1">
                <Badge className={`px-2.5 py-1 rounded-full app-text-technical ${getStatusColor(currentStatus)} text-white border-none shadow-sm`}>
                  {currentStatus}
                </Badge>
                <span className="app-text-metadata">#{task.task_id.slice(0, 8)}</span>
              </div>
              <h3 className="text-lg font-semibold text-foreground tracking-tight leading-none truncate max-w-[400px]">
                {task.user_prompt || task.prompt || 'Active Process'}
              </h3>
            </div>
          </div>

          <div className="flex bg-secondary/30 p-1 rounded-xl border border-border/10 shadow-inner">
            {[
              { id: 'overview', icon: LayoutDashboard, label: 'Overview' },
              { id: 'logs', icon: Terminal, label: 'Logs' },
              { id: 'deployment', icon: Globe, label: 'Preview' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-lg app-text-metadata transition-all duration-300 ${activeTab === tab.id
                  ? 'bg-card text-primary shadow-md border border-border/20 translate-y-[-1px]'
                  : 'text-muted-foreground/60 hover:text-foreground hover:bg-white/5 opacity-70 hover:opacity-100'
                  }`}
              >
                <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-primary' : 'opacity-40'}`} />
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => { fetchMonitorData(); fetchMemory(); }}
              className="h-10 px-5 rounded-xl border-border/20 text-muted-foreground/60 hover:text-foreground app-text-metadata transition-all"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : 'opacity-50'}`} />
              Refresh
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden relative">
        <ScrollArea className="h-full w-full custom-scrollbar">
          <div className="p-8">

            {activeTab === 'overview' && (
              <div className="max-w-4xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">

                {(geminiError || keyRotationStatus) && (
                  <div className="space-y-4">
                    {geminiError && (
                      <div className="flex items-center gap-4 p-5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600">
                        <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
                        <div className="app-text-metadata">{geminiError.message}</div>
                      </div>
                    )}
                    {keyRotationStatus && (
                      <div className="flex items-center gap-4 p-5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700">
                        <RefreshCw className="w-5 h-5 text-amber-500 animate-spin shrink-0" />
                        <div className="app-text-metadata">{keyRotationStatus.message}</div>
                      </div>
                    )}
                  </div>
                )}

                <div className="bg-card/50 backdrop-blur-sm rounded-2xl p-10 border border-border/10 relative overflow-hidden group shadow-sm">
                  <div className="absolute top-0 right-0 p-10 opacity-[0.03] group-hover:opacity-[0.05] transition-opacity duration-1000">
                    <Activity className="w-40 h-40" />
                  </div>

                  <div className="flex items-center justify-between mb-8 relative z-10">
                    <div className="flex items-center gap-3">
                      <div className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse shadow-[0_0_8px_rgba(var(--primary),0.4)]" />
                      <span className="app-text-metadata">Execution Progress</span>
                    </div>
                    <div className="text-right">
                      <span className="text-5xl font-black tracking-tighter text-primary">{overallProgressPct}%</span>
                      <p className="app-text-metadata mt-1">Completion Level</p>
                    </div>
                  </div>

                  <div className="relative z-10">
                    {currentWorkflow && (currentWorkflow.name === 'End-to-End Plan + Execute' || currentWorkflow.name === 'io8 Default') ? (
                      <SubworkflowSlider
                        workflow={currentWorkflow}
                        agents={{}}
                        currentStatus={currentStatus}
                        currentAgent={monitorData?.current_agent || task.current_agent}
                        completedAgents={cumulativeCompletedAgents}
                      />
                    ) : (
                      <div className="space-y-8">
                        <div className="flex justify-between items-end">
                          <div>
                            <p className="app-text-metadata mb-2">Current Step</p>
                            <h4 className="text-xl font-semibold tracking-tight text-foreground">{monitorData?.current_agent || 'Initializing...'}</h4>
                          </div>
                          <Button variant="ghost" size="xs" onClick={resetWorkflowSequence} className="app-text-metadata opacity-20 hover:opacity-100 transition-all">Reset Progress</Button>
                        </div>
                        <div className="h-2 rounded-full bg-secondary/20 shadow-inner relative overflow-hidden">
                          <div
                            className="absolute inset-y-0 left-0 bg-primary transition-all duration-1000 ease-out"
                            style={{ width: `${overallProgressPct}%` }}
                          />
                        </div>
                        <div className="flex flex-wrap gap-2.5 pt-2">
                          {fullWorkflowSequence.map((agent, i) => {
                            const isDone = cumulativeCompletedAgents.includes(agent);
                            const isCurrent = agent === (monitorData?.current_agent || task.current_agent);
                            return (
                              <div key={i} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border app-text-technical transition-all duration-300 ${isDone ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-500' :
                                isCurrent ? 'bg-primary/5 border-primary/20 text-primary animate-pulse' :
                                  'bg-secondary/10 border-border/10 text-muted-foreground/30'
                                }`}>
                                {agent}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="md:col-span-2 bg-card rounded-2xl p-10 border border-border/10 shadow-sm">
                    <div className="flex items-center gap-3 mb-8">
                      <Terminal className="w-5 h-5 text-primary/40" />
                      <span className="app-text-metadata">Task Adjustment</span>
                    </div>
                    <textarea
                      placeholder="Enter a new instruction..."
                      value={rePrompt || ''}
                      onChange={(e) => setRePrompt(e.target.value)}
                      className="w-full bg-secondary/10 border border-border/10 min-h-[120px] rounded-xl p-6 app-text-label resize-none focus:ring-1 focus:ring-primary/20 outline-none transition-all mb-8 font-medium placeholder:text-muted-foreground/20"
                    />
                    <div className="flex gap-4">
                      <Button
                        onClick={handleRerun}
                        disabled={!rePrompt?.trim()}
                        className="flex-1 rounded-xl bg-primary text-primary-foreground transition-all active:scale-95 app-text-metadata"
                      >
                        <RefreshCw className="w-4 h-4 mr-3" /> Run Task
                      </Button>
                      {canResume && (
                        <Button
                          variant="outline"
                          onClick={handleResume}
                          disabled={resumingWorkflow}
                          className="flex-1 rounded-xl border-amber-500/20 text-amber-500 app-text-metadata h-12 hover:bg-amber-500/5 transition-all"
                        >
                          {resumingWorkflow ? 'Resuming...' : 'Resume Task'}
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="bg-card rounded-2xl p-10 border border-border/10 flex flex-col items-center justify-center text-center group shadow-sm">
                    <div className="w-16 h-16 rounded-xl bg-secondary/20 flex items-center justify-center mb-8 border border-border/10 group-hover:scale-110 transition-transform duration-500">
                      <History className="w-8 h-8 text-primary/40" />
                    </div>
                    <h5 className="app-text-label mb-2">Task Memory</h5>
                    <p className="app-text-metadata mb-10 max-w-[180px] leading-relaxed">Persistent session memory and state context.</p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => { setMemoryDraft(JSON.stringify({ history: memory.history }, null, 2)); setShowMemoryModal(true); }}
                      className="w-full rounded-xl border-border/10 app-text-metadata h-11 hover:bg-secondary/10 transition-all font-sans"
                    >
                      View Context
                    </Button>
                  </div>
                </div>

              </div>
            )}

            {activeTab === 'logs' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 h-full flex flex-col">
                <div className="flex items-center justify-between mb-8 px-4">
                  <div className="flex items-center gap-4">
                    <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                      <Terminal className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="app-text-technical opacity-40 block">Live Logs</span>
                      <span className="app-text-metadata opacity-20">Real-time task execution records.</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setAutoScrollLogs(!autoScrollLogs)}
                    className={`flex items-center gap-3 px-5 h-10 rounded-xl app-text-metadata transition-all border ${autoScrollLogs ? 'bg-primary/5 text-primary border-primary/20' : 'bg-secondary/10 text-muted-foreground/30 border-border/10'
                      }`}
                  >
                    Auto-scroll: {autoScrollLogs ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="flex-1 min-h-[500px] bg-secondary/5 border border-border/10 rounded-[32px] overflow-hidden flex flex-col relative shadow-inner">
                  <ScrollArea className="h-full w-full custom-scrollbar">
                    <div className="p-10 font-mono app-text-technical leading-relaxed">
                      {visibleLogs.length === 0 ? (
                        <div className="py-32 flex flex-col items-center justify-center opacity-10">
                          <Terminal className="w-16 h-16 mb-4" />
                          <span className="app-text-technical">Waiting for logs...</span>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {visibleLogs.map((log, idx) => (
                            <div key={idx} className="flex gap-6 hover:bg-white/5 py-1 px-4 rounded-lg transition-all group">
                              <span className="w-12 app-text-technical opacity-20 select-none">
                                {String(idx + 1).padStart(4, '0')}
                              </span>
                              <div className="flex-1">
                                <span className={`${log.level?.toLowerCase() === 'error' ? 'text-rose-500/80 font-semibold' :
                                  log.level?.toLowerCase() === 'warn' ? 'text-amber-500/80 font-semibold' :
                                    'text-foreground/80'
                                  }`}>
                                  {log.message}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      <div ref={logsEndRef} />
                    </div>
                  </ScrollArea>
                </div>
              </div>
            )}

            {activeTab === 'deployment' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-2xl mx-auto py-20 text-center">
                <div className="p-10 rounded-[48px] bg-card border border-border/10 w-fit mx-auto shadow-2xl mb-12">
                  <Globe className={`w-16 h-16 text-primary/30 ${loading ? 'animate-pulse' : ''}`} />
                </div>

                <h3 className="text-4xl font-semibold mb-4 tracking-tight text-foreground">Project Link</h3>
                <p className="app-text-metadata mb-12 max-w-sm mx-auto">
                  Secure preview link for your generated application.
                </p>

                {frontendUrl ? (
                  <div className="p-12 rounded-[40px] bg-emerald-500/5 border border-emerald-500/10 shadow-xl">
                    <Badge className="bg-emerald-500/10 text-emerald-500 border-none rounded-full px-5 py-1 mb-8 app-text-technical">Link Active</Badge>
                    <div className="app-text-label font-mono break-all text-foreground p-6 rounded-2xl bg-background border border-border/10 mb-10 shadow-inner">
                      {frontendUrl.replace(/\"/g, '').trim()}
                    </div>
                    <div className="flex gap-4 justify-center">
                      <Button asChild className="h-14 px-10 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white transition-all active:scale-95 app-text-metadata">
                        <a href={frontendUrl} target="_blank" rel="noreferrer">Open Project</a>
                      </Button>
                      <Button variant="outline" className="h-14 w-14 rounded-xl border-border/10 bg-background" onClick={fetchMonitorData}>
                        <RefreshCw className="w-5 h-5 text-muted-foreground/30" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="p-16 rounded-[40px] border-2 border-dashed border-border/10 bg-secondary/5">
                    <Button
                      onClick={handleCreateShare}
                      disabled={creatingShare}
                      className="rounded-xl px-16 h-16 bg-primary text-primary-foreground transition-all active:scale-95 app-text-metadata"
                    >
                      {creatingShare ? 'Generating...' : 'Generate link'}
                    </Button>
                  </div>
                )}
              </div>
            )}

          </div>
        </ScrollArea>
      </div>

      {showMemoryModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xl flex items-center justify-center z-50 p-6 animate-in fade-in duration-300">
          <div className="bg-card border border-border/20 rounded-[40px] w-full max-w-3xl p-10 shadow-2xl relative overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xl font-semibold tracking-tight text-foreground">Task Memory</h4>
                  <p className="app-text-metadata opacity-30 mt-1">Edit task memory context</p>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setShowMemoryModal(false)} className="rounded-full h-10 w-10 opacity-40 hover:opacity-100">
                <X className="w-5 h-5" />
              </Button>
            </div>

            <ScrollArea className="h-96 w-full rounded-2xl border border-border/10 bg-secondary/5 mb-8">
              <textarea
                className="w-full h-full bg-transparent p-6 app-text-technical text-blue-400/80 focus:outline-none resize-none"
                value={memoryDraft}
                onChange={(e) => setMemoryDraft(e.target.value)}
              />
            </ScrollArea>

            <div className="flex items-center justify-end gap-4">
              <Button variant="ghost" className="rounded-xl px-6 app-text-metadata opacity-40 hover:opacity-100 h-12" onClick={() => setMemoryDraft(JSON.stringify({ history: memory.history }, null, 2))}>Reset</Button>
              <Button onClick={saveMemory} disabled={savingMemory} className="rounded-xl px-10 bg-primary text-primary-foreground app-text-metadata h-12 shadow-lg">
                {savingMemory ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskMonitor;
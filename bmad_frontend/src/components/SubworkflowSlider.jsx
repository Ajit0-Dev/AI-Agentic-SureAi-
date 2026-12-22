import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { 
  ChevronLeft, 
  ChevronRight, 
  Layout, 
  Code, 
  Terminal, 
  Globe, 
  X, 
  Activity, 
  Database,
  Coins,
  Cpu,
  CheckCircle,
  Zap,
  FileCode,
  GitBranch,
  Package,
  Search,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import WorkspaceExplorer from './WorkspaceExplorer';
import { ScrollArea } from './ui/scroll-area';
import { Tabs, TabsList, TabsTrigger, TabsContent } from './ui/tabs';

// --- Agent default summaries (shown when logs dont have enough info) ---
const AGENT_DEFAULT_SUMMARIES = {
  analyst:             'Analyzed business requirements and produced detailed technical specifications.',
  architect:           'Designed system architecture and finalized the technology stack.',
  pm:                  'Created product roadmap, user stories, and defined acceptance criteria.',
  sm:                  'Organized sprint backlog, assigned priorities, and created task list.',
  developer:           'Implemented core application features and wrote production-ready code.',
  devops:              'Configured CI/CD pipeline, Docker, and deployment infrastructure.',
  tester:              'Executed test suites and validated application quality and stability.',
  directory_structure: 'Scaffolded project workspace and initialized directory layout.',
  io8codermaster:      'Generated boilerplate configuration and project starter files.',
  io8analyst:          'Analyzed io8-specific business requirements.',
  io8architect:        'Designed io8 system architecture.',
  io8developer:        'Implemented io8 application features.',
  io8sm:               'Organized io8 sprint tasks and backlog.',
};

// --- Per-agent icon map ---
const getAgentIcon = (agentName, size = 'w-4 h-4') => {
  const key = (agentName || '').toLowerCase().replace(/^io8/, '');
  const icons = {
    analyst:             <Search className={size} />,
    architect:           <Layout className={size} />,
    pm:                  <Database className={size} />,
    sm:                  <GitBranch className={size} />,
    developer:           <Code className={size} />,
    devops:              <Cpu className={size} />,
    tester:              <Activity className={size} />,
    directory_structure: <Package className={size} />,
    io8codermaster:      <FileCode className={size} />,
    codermaster:         <FileCode className={size} />,
  };
  return icons[key] || <Zap className={size} />;
};

const SubworkflowSlider = ({
  workflow,
  agents,
  currentStatus,
  currentAgent,
  completedAgents = [],
  taskId,
  tokenCounts,
  visibleLogs = [],
  autoScrollLogs,
  setAutoScrollLogs,
  onClose,
  onResume,
  onRestart,
  isMaximized,
  onToggleMaximize,
  currentSteps = [],
  onAction = () => {}, // For io8 and Git actions
}) => {
  const [activeTab, setActiveTab] = useState('pipeline');
  const logsEndRef = useRef(null);
  const logsContainerRef = useRef(null);

  // --- Auto-switch to pipeline tab when an agent becomes active ---
  useEffect(() => {
    if (currentAgent && activeTab !== 'pipeline') {
      // Only switch if it was on logs
    }
  }, [currentAgent]);

  // --- Auto-scroll logic for logs tab ---
  useEffect(() => {
    if (activeTab === 'logs' && autoScrollLogs && logsContainerRef.current) {
      const viewport = logsContainerRef.current.querySelector('[data-radix-scroll-area-viewport]') || logsContainerRef.current;
      if (viewport) viewport.scrollTop = viewport.scrollHeight;
    }
  }, [visibleLogs, activeTab, autoScrollLogs]);

  // --- Compute per-agent completion summaries from logs ---
  const agentSummaries = useMemo(() => {
    const summaries = {};
    completedAgents.forEach(agentName => {
      const key = agentName.toLowerCase();
      // Filter relevant logs for this agent
      const agentLogs = visibleLogs.filter(log => {
        const msg = (log.message || '').toLowerCase();
        const notDebug = log.level !== 'DEBUG';
        const relevantLength = msg.length > 10 && msg.length < 200;
        const mentionsAgent = msg.includes(key) || msg.includes(key.replace(/^io8/, ''));
        return notDebug && relevantLength && mentionsAgent;
      });
      // Find the best completion message
      const successLog = [...agentLogs].reverse().find(log => {
        const msg = (log.message || '').toLowerCase();
        return msg.includes('success') || msg.includes('completed') ||
               msg.includes('finished') || msg.includes('created') ||
               msg.includes('generated') || msg.includes('done');
      });
      if (successLog) {
        let msg = successLog.message.replace(/^\[.*?\]\s*/, '').replace(/^(INFO|DEBUG|ERROR|WARNING)\s*/i, '').trim();
        summaries[agentName] = msg.length > 110 ? msg.slice(0, 110) + '…' : msg;
      } else {
        summaries[agentName] = AGENT_DEFAULT_SUMMARIES[key] || `${agentName.replace(/_/g, ' ')} completed its tasks successfully.`;
      }
    });
    return summaries;
  }, [completedAgents, visibleLogs]);

  // --- Live activity: last meaningful log line for current agent ---
  const liveActivity = useMemo(() => {
    if (!currentAgent) return [];
    const relevant = visibleLogs
      .filter(log => {
        const msg = (log.message || '');
        return log.level !== 'DEBUG' && msg.length > 5 && msg.length < 250;
      })
      .slice(-5)
      .map(log => log.message);
    return relevant;
  }, [currentAgent, visibleLogs]);

  const getAgentStatus = (agentName) => {
    if (completedAgents.includes(agentName)) return 'completed';
    if (currentAgent === agentName) return 'current';
    return 'pending';
  };

  // Agent sequence with sensible fallback
  const agentSequence = useMemo(() => {
    const seq = workflow?.agent_sequence;
    if (Array.isArray(seq) && seq.length > 0) return seq;
    // fallback to show basic pipeline skeleton
    return ['analyst', 'architect', 'developer', 'devops'];
  }, [workflow?.agent_sequence]);

  const isTaskActive = currentStatus === 'in_progress';

  // --- Log level colour ---
  const logLevelStyle = (level) => {
    if (level === 'ERROR') return 'bg-red-500/20 text-red-400';
    if (level === 'WARNING') return 'bg-yellow-500/20 text-yellow-400';
    return 'bg-blue-500/20 text-blue-400';
  };

  return (
    <div className="flex flex-col h-full bg-card overflow-hidden">
      {/* ── Header ── */}
      <div className="artifact-header flex items-center justify-between border-b border-border/50 bg-background/20 backdrop-blur-md px-5 py-3 flex-shrink-0">
        {/* Left: Status + Name */}
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${isTaskActive ? 'bg-primary animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.6)]' : 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]'}`} />
          <div className="min-w-0">
            <h2 className="app-text-label truncate max-w-[220px]">
              {workflow?.name || 'Project Workspace'}
            </h2>
            <p className="app-text-metadata opacity-70 truncate max-w-[220px]">
              {isTaskActive ? `Running: ${currentAgent || 'Initializing...'}` : (currentStatus === 'completed' ? 'Task completed' : currentStatus || 'Ready')}
            </p>
          </div>
        </div>

        {/* Right: Token pills + controls */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Quick Actions (Moved from Chat) */}
          <div className="hidden sm:flex items-center gap-1.5 mr-2">
             <Button
                variant="outline" size="sm" onClick={() => onAction('io8')}
                className="h-7 app-text-technical gap-1 px-3 border-violet-500/30 text-violet-400 hover:bg-violet-500/10 hover:border-violet-500/50 rounded-full"
                title="Create io8 project"
              >
                <Package className="w-3 h-3" /> io8
              </Button>
              <Button
                variant="outline" size="sm" onClick={() => onAction('git')}
                className="h-7 app-text-technical gap-1 px-3 border-orange-500/30 text-orange-400 hover:bg-orange-500/10 hover:border-orange-500/50 rounded-full"
                title="Commit to Gitea"
              >
                <GitBranch className="w-3 h-3" /> Commit
              </Button>
          </div>

          <div className="hidden xl:flex items-center gap-1.5">
            <div className="usage-pill">
              <span className="text-muted-foreground/60">IN</span>
              <span className="usage-pill-highlight text-blue-400">{(tokenCounts?.input || 0).toLocaleString()}</span>
            </div>
            <div className="usage-pill">
              <span className="text-muted-foreground/60">OUT</span>
              <span className="usage-pill-highlight text-green-400">{(tokenCounts?.output || 0).toLocaleString()}</span>
            </div>
            <div className="usage-pill border-primary/20 bg-primary/5">
              <span className="text-muted-foreground/60">TOT</span>
              <span className="usage-pill-highlight text-primary">{(tokenCounts?.total || 0).toLocaleString()}</span>
            </div>
          </div>
          <div className="flex items-center bg-muted/20 rounded-full border border-border/30 p-0.5">
            <Button
              variant="ghost" size="icon"
              onClick={onToggleMaximize}
              className="h-7 w-7 rounded-full hover:bg-primary/10 transition-colors"
              title={isMaximized ? 'Restore' : 'Maximize'}
            >
              {isMaximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </Button>
            <Button
              variant="ghost" size="icon"
              onClick={onClose}
              className="h-7 w-7 rounded-full hover:bg-destructive/10 hover:text-destructive transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* ── Tabs ── */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-shrink-0 px-5 py-3 bg-card/30 border-b border-border/20">
          <TabsList className="artifact-tab-list w-full">
            <TabsTrigger value="pipeline" className="artifact-tab-trigger flex-1">
              <Activity className="w-3 h-3 mr-1.5" /> Pipeline
            </TabsTrigger>
            <TabsTrigger value="preview" className="artifact-tab-trigger flex-1">
              <Globe className="w-3 h-3 mr-1.5" /> Preview
            </TabsTrigger>
            <TabsTrigger value="code" className="artifact-tab-trigger flex-1">
              <Code className="w-3 h-3 mr-1.5" /> Code
            </TabsTrigger>
            <TabsTrigger value="logs" className="artifact-tab-trigger flex-1">
              <Terminal className="w-3 h-3 mr-1.5" />
              Logs
              {isTaskActive && <span className="ml-1.5 w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />}
            </TabsTrigger>
          </TabsList>
        </div>

        <div className="flex-1 overflow-hidden">

          {/* ── Pipeline View ── */}
          <TabsContent value="pipeline" className="h-full mt-0 data-[state=inactive]:hidden">
            <ScrollArea className="h-full">
              <div className="px-6 py-5">
                {/* Progress bar */}
                {agentSequence.length > 0 && (
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-2">
                      <span className="app-text-metadata opacity-60">
                        Task Progress
                      </span>
                      <span className="app-text-technical text-primary">
                        {completedAgents.length}/{agentSequence.length}
                      </span>
                    </div>
                    <div className="h-1 bg-muted/30 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-primary to-green-500 rounded-full transition-all duration-700"
                        style={{ width: `${agentSequence.length > 0 ? (completedAgents.length / agentSequence.length) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Agent pipeline */}
                <div className="relative">
                  <div className="absolute left-[15px] top-2 bottom-2 w-[2px] bg-gradient-to-b from-border/50 via-border/30 to-transparent" />
                  
                  {agentSequence.map((agent, index) => {
                    const status = getAgentStatus(agent);
                    const isCurrent = status === 'current';
                    const isCompleted = status === 'completed';
                    const summary = agentSummaries[agent];

                    return (
                      <div
                        key={`${agent}-${index}`}
                        className={`relative flex items-start gap-4 mb-7 last:mb-0 transition-all duration-500 ${status === 'pending' ? 'opacity-35' : 'opacity-100'}`}
                        style={{ animationDelay: `${index * 80}ms` }}
                      >
                        {/* Node icon */}
                        <div className={`pipeline-node-icon flex-shrink-0 ${status}`}>
                          {isCompleted ? <CheckCircle className="w-4 h-4" /> : getAgentIcon(agent)}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0 pb-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="pipeline-agent-name uppercase app-text-technical">
                              {agent.replace(/_/g, ' ')}
                            </span>
                            <Badge
                              variant={isCompleted ? 'default' : isCurrent ? 'default' : 'outline'}
                              className={`pipeline-agent-status app-text-technical px-1.5 flex-shrink-0 ${
                                isCompleted ? 'bg-green-500/20 text-green-400 border-green-500/30' :
                                isCurrent ? 'bg-primary/20 text-primary border-primary/30' :
                                'text-muted-foreground/40'
                              }`}
                            >
                              {status}
                            </Badge>
                          </div>

                          {/* Completion summary */}
                          {isCompleted && summary && (
                            <p className="mt-1.5 app-text-metadata opacity-70 leading-relaxed italic border-l-2 border-green-500/30 pl-2">
                              {summary}
                            </p>
                          )}

                          {/* Live activity for current agent */}
                          {isCurrent && (
                            <div className="pipeline-thinking-bubble mt-2">
                              <div className="flex items-center gap-2 mb-2">
                                <Activity className="w-3 h-3 text-primary animate-spin flex-shrink-0" />
                                <span className="app-text-technical text-primary">
                                  {isTaskActive ? 'Processing...' : 'Standby'}
                                </span>
                              </div>
                              
                              {/* --- Granular Steps Feed --- */}
                              {currentSteps && currentSteps.length > 0 ? (
                                <div className="space-y-2 pl-1 mb-2 border-l border-primary/20">
                                  {currentSteps.map((step, si) => (
                                    <div key={`step-${si}`} className="flex items-center gap-2 animate-in fade-in slide-in-from-left-2" style={{ animationDelay: `${si * 50}ms` }}>
                                      {step.status === 'completed' ? (
                                        <CheckCircle className="w-3 h-3 text-green-500 flex-shrink-0" />
                                      ) : step.status === 'active' ? (
                                        <div className="relative flex-shrink-0 w-3 h-3 flex items-center justify-center">
                                          <div className="absolute w-2 h-2 rounded-full bg-primary animate-ping" />
                                          <div className="relative w-2 h-2 rounded-full bg-primary shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
                                        </div>
                                      ) : (
                                        <div className="w-2 h-2 rounded-full bg-muted-foreground/20 flex-shrink-0 ml-0.5" />
                                      )}
                                      <span className={`app-text-metadata leading-tight ${step.status === 'active' ? 'text-primary font-semibold' : 'opacity-60'}`}>
                                        {step.name}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              ) : liveActivity.length > 0 && (
                                <div className="space-y-0.5">
                                  {liveActivity.slice(-2).map((line, i) => (
                                    <p key={i} className="app-text-metadata opacity-80 leading-relaxed truncate">
                                      {line}
                                    </p>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Resume/Restart controls at bottom */}
                {(onResume || onRestart) && currentStatus !== 'in_progress' && (
                  <div className="mt-6 flex gap-2">
                    {onResume && (
                      <Button variant="outline" size="sm" onClick={onResume} className="flex-1 rounded-full app-text-metadata h-8 border-primary/30 hover:bg-primary/10">
                        <ChevronRight className="w-3.5 h-3.5 mr-1" /> Resume
                      </Button>
                    )}
                    {onRestart && (
                      <Button variant="ghost" size="sm" onClick={onRestart} className="flex-1 rounded-full app-text-metadata h-8 text-muted-foreground hover:text-foreground">
                        <ChevronLeft className="w-3.5 h-3.5 mr-1" /> Restart
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* ── Preview View ── */}
          <TabsContent value="preview" className="h-full mt-0 data-[state=inactive]:hidden">
            <div className="h-full mx-6 my-4 rounded-3xl border border-border/50 bg-slate-900/50 flex flex-col items-center justify-center relative overflow-hidden ring-1 ring-primary/5">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.04),transparent_70%)]" />
              <div className="text-center p-8 z-10">
                <div className="w-20 h-20 rounded-3xl bg-slate-800/80 flex items-center justify-center mx-auto mb-5 border border-slate-700/50 shadow-2xl">
                  <Globe className="w-10 h-10 text-primary/50 animate-pulse" />
                </div>
                <h3 className="text-slate-100 app-text-label">Live Preview Pending</h3>
                <p className="text-slate-500 app-text-metadata mt-2 max-w-[240px] mx-auto leading-relaxed">
                  Once the build agents complete, the live application preview will appear here.
                </p>
              </div>
            </div>
          </TabsContent>

          {/* ── Code View ── */}
          <TabsContent value="code" className="h-full mt-0 data-[state=inactive]:hidden">
            <div className="h-full mx-6 my-4 border border-border/40 rounded-3xl overflow-hidden shadow-2xl bg-card/20 backdrop-blur-md">
              <WorkspaceExplorer taskId={taskId} />
            </div>
          </TabsContent>

          {/* ── Logs View ── */}
          <TabsContent value="logs" className="h-full mt-0 data-[state=inactive]:hidden">
            <div className="h-full flex flex-col gap-3 px-6 py-4">
              <div className="flex items-center justify-between flex-shrink-0">
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-primary" />
                  <span className="app-text-metadata">System Console</span>
                  {isTaskActive && (
                    <span className="flex items-center gap-1 app-text-technical text-green-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" /> LIVE
                    </span>
                  )}
                </div>
                <Button
                  variant="ghost" size="sm"
                  onClick={() => setAutoScrollLogs(!autoScrollLogs)}
                  className={`h-7 px-3 rounded-full app-text-metadata transition-all ${autoScrollLogs ? 'bg-primary/10 text-primary border border-primary/20' : 'text-muted-foreground'}`}
                >
                  Auto-scroll {autoScrollLogs ? 'ON' : 'OFF'}
                </Button>
              </div>

              <ScrollArea
                ref={logsContainerRef}
                className="flex-1 rounded-2xl border border-border/30 bg-black/90 p-5 font-mono shadow-2xl ring-1 ring-white/5"
              >
                <div className="space-y-1.5">
                  {visibleLogs && visibleLogs.length > 0 ? (
                    visibleLogs.map((log, i) => (
                      <div
                        key={`${taskId}-log-${i}`}
                        className="app-text-technical leading-relaxed flex items-start gap-2 pl-1 hover:bg-white/5 rounded transition-colors group"
                      >
                        <span className="opacity-30 tabular-nums app-text-technical flex-shrink-0 pt-0.5">
                          {new Date(log.timestamp).toLocaleTimeString([], { hour12: false })}
                        </span>
                        <span className={`font-semibold px-1.5 py-0 rounded app-text-technical flex-shrink-0 ${logLevelStyle(log.level)}`}>
                          {log.level}
                        </span>
                        <span className="text-slate-300 break-all group-hover:text-white transition-colors">{log.message}</span>
                      </div>
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center py-16 opacity-30">
                      <Terminal className="w-10 h-10 mb-3" />
                      <p className="app-text-metadata">Waiting for logs...</p>
                    </div>
                  )}
                  <div ref={logsEndRef} />
                </div>
              </ScrollArea>
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
};

export default SubworkflowSlider;

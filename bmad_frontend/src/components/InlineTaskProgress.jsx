import React, { useState, useEffect, useRef } from 'react';
import { Loader2, Code2, CheckCircle2, ChevronDown, ChevronRight } from 'lucide-react';

const FRIENDLY_STEPS = {
  'directory_structure': 'Structuring project files and directories',
  'analyst': 'Analyzing requirements and planning architecture',
  'architect': 'Designing system components',
  'developer': 'Writing core application code',
  'quality_assurance': 'Reviewing code for quality and bugs',
  'security': 'Running security audits',
  'deployment': 'Preparing deployment configuration',
  'io8subagent': 'Executing granular implementation step'
};

const InlineTaskProgress = ({ monitorData, logs }) => {
  const [isLogsExpanded, setIsLogsExpanded] = useState(true);
  const logContainerRef = useRef(null);

  // Auto scroll logs
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs, isLogsExpanded]);

  if (!monitorData) return null;

  const currentStatus = monitorData.status;
  const currentAgent = monitorData.currentAgent || 'Starting...';
  const progressPercent = monitorData.progress || 0;

  // Determine if we are actively working
  const isWorking = currentStatus === 'in_progress';
  const isCompleted = currentStatus === 'completed';
  const isFailed = currentStatus === 'failed';

  // Get friendly agent name
  let friendlyAgent = currentAgent;
  if (currentAgent.includes('io8subagent')) {
    friendlyAgent = 'Executing granular implementation step';
  } else {
    friendlyAgent = FRIENDLY_STEPS[currentAgent.toLowerCase()] || `Running ${currentAgent} tasks`;
  }

  // Filter logs for code/terminal preview - only showing errors or [ACTION] tags
  const previewLogs = logs
    ? [...logs]
      .filter(log => log.level === 'ERROR' || log.message.includes('[ACTION]'))
      .reverse()
      .slice(0, 50)
      .reverse()
    : [];

  // Helper to parse file names out of the message and wrap them in styled elements
  const formatActionMessage = (message) => {
    // Remove the [ACTION] tag
    let cleanMsg = message.replace('[ACTION]', '').trim();

    // Simple regex to find file paths (e.g. src/App.js, index.html, components/Header.jsx)
    // Matches typical file extensions
    const fileRegex = /([a-zA-Z0-9_\-./]+\.[a-zA-Z0-9]+)/g;

    const parts = cleanMsg.split(fileRegex);

    return parts.map((part, i) => {
      if (part.match(fileRegex)) {
        return (
          <span key={i} className="text-blue-400 bg-blue-500/10 px-1 py-0.5 rounded border border-blue-500/20 font-medium">
            {part}
          </span>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  return (
    <div className="flex flex-col gap-4 mt-6 max-w-3xl animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* Working Header */}
      <div className="flex items-center gap-3 ml-2">
        {isWorking ? (
          <Loader2 className="w-5 h-5 text-orange-500 animate-spin" />
        ) : isCompleted ? (
          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
        ) : (
          <div className="w-5 h-5 rounded-full bg-red-500/20 flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-red-500" />
          </div>
        )}
        <span className="app-text-label">
          {isWorking ? 'Working' : isCompleted ? 'Completed' : 'Stopped'}
        </span>
      </div>

      {/* Vertical Pipeline Trace */}
      <div className="relative pl-4 border-l-2 border-slate-700/50 ml-4 py-2 flex flex-col gap-6">

        {/* Step Indicator */}
        <div className="relative flex items-start gap-4">
          <div className="absolute -left-[21px] top-1.5 w-3 h-3 bg-slate-800 border-2 border-slate-500 rounded-full" />
          <div className="flex flex-col gap-1 w-full">
            <span className="app-text-metadata flex items-center gap-2">
              <Code2 className="w-4 h-4 text-slate-500" />
              {isWorking ? friendlyAgent : 'Pipeline execution finished'}
            </span>
            {isWorking && (
              <div className="w-full bg-slate-800 rounded-full h-1 mt-1 max-w-sm overflow-hidden">
                <div
                  className="bg-indigo-500 h-1 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${Math.max(5, progressPercent)}%` }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Code/Terminal Preview Block */}
        <div className="relative flex items-start gap-4">
          <div className="absolute -left-[21px] top-1.5 w-3 h-3 bg-slate-800 border-2 border-slate-500 rounded-sm" />

          <div className="w-full max-w-2xl bg-[#0d1117] border border-slate-700/60 rounded-xl overflow-hidden shadow-xl">
            {/* Terminal Header */}
            <div
              className="px-4 py-2 bg-slate-800/40 border-b border-slate-700/60 flex items-center justify-between cursor-pointer hover:bg-slate-800/60 transition-colors"
              onClick={() => setIsLogsExpanded(!isLogsExpanded)}
            >
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
                </div>
                <span className="app-text-technical ml-2">action_feed</span>
              </div>
              {isLogsExpanded ? (
                <ChevronDown className="w-4 h-4 text-slate-500" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-500" />
              )}
            </div>

            {/* Terminal Body */}
            {isLogsExpanded && (
              <div
                ref={logContainerRef}
                className="p-4 h-48 overflow-y-auto app-text-technical leading-relaxed custom-scrollbar scroll-smooth"
              >
                {previewLogs.length === 0 ? (
                  <div className="text-slate-500 italic">Initializing execution environment...</div>
                ) : (
                  previewLogs.map((log, idx) => {
                    const isError = log.level === 'ERROR';

                    return (
                      <div key={idx} className={`mb-2 break-words animate-in fade-in slide-in-from-left-1 duration-300 ${isError ? 'text-red-400' : 'text-slate-300'}`}>
                        {isError ? log.message : formatActionMessage(log.message)}
                      </div>
                    );
                  })
                )}
                {isWorking && (
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-emerald-500">➜</span>
                    <span className="w-2 h-4 bg-slate-400 animate-pulse" />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InlineTaskProgress;

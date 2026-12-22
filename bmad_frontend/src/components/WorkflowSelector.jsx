import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { CheckCircle, Clock, MoreVertical, RefreshCw, Layers, ChevronDown } from 'lucide-react';
import { API_BASE_URL, getApiUrl } from '../config/environment';
import authService from '../services/authService';

function WorkflowSelector({ onWorkflowSelect, selectedWorkflow, agents, compact = false, minimal = false, selectedWorkflowSequence = [], onWorkflowSequenceChange }) {
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showSelector, setShowSelector] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef(null);
  const retryTimerRef = useRef(null);

  // Fetch workflows on component mount
  useEffect(() => {
    fetchWorkflows();
  }, []);

  const fetchWorkflows = async (retryCount = 0) => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/workflows`, {
        headers: {
          ...authService.getAuthHeader()
        }
      });
      if (response.ok) {
        const data = await response.json();
        const fetchedWorkflows = data.workflows || [];
        setWorkflows(fetchedWorkflows);

        if (fetchedWorkflows.length <= 4 && retryCount < 10) {
          retryTimerRef.current = setTimeout(() => {
            fetchWorkflows(retryCount + 1);
          }, 1500);
          return;
        } else {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    } catch (error) {
      setLoading(false);
    }
  };

  const handleWorkflowSelect = (workflow) => {
    onWorkflowSelect(workflow);
    setShowSelector(false);
  };

  const normalizeSeq = (seq) => {
    if (Array.isArray(seq)) return seq;
    if (typeof seq === 'string') {
      try { return JSON.parse(seq); } catch { return []; }
    }
    return [];
  };

  const getSelectedWorkflowDisplay = () => {
    if (!selectedWorkflow) {
      const defaultWf = workflows.find(w => w.is_default);
      const count = defaultWf ? normalizeSeq(defaultWf.agent_sequence).length : 6;
      return {
        name: 'Standard Workflow',
        description: 'Comprehensive assistant sequence for complex tasks.',
        agentCount: count
      };
    }

    return {
      name: selectedWorkflow.name,
      description: selectedWorkflow.description || 'No description',
      agentCount: normalizeSeq(selectedWorkflow.agent_sequence).length || 0
    };
  };

  const display = getSelectedWorkflowDisplay();

  useEffect(() => {
    const onClose = () => setShowSelector(false);
    document.addEventListener('close-workflow-selector', onClose);
    return () => document.removeEventListener('close-workflow-selector', onClose);
  }, []);

  useEffect(() => {
    if (!showSelector) return;
    const handleClickOutside = (ev) => {
      const root = containerRef.current;
      if (root && !root.contains(ev.target)) {
        setShowSelector(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showSelector]);

  if (minimal) {
    return (
      <div ref={containerRef} className="relative inline-block">
        <button
          onClick={() => setShowSelector(!showSelector)}
          className="h-9 px-4 bg-background-soft/40 dark:bg-card/20 hover:bg-secondary/60 border border-border/20 dark:border-border/40 rounded-2xl transition-all flex items-center gap-2.5 focus:ring-0 shadow-none group active:scale-95"
        >
          <div className="p-1.5 rounded-lg bg-primary/10 border border-primary/20">
            <Layers className="w-3 h-3 text-primary" />
          </div>
          <span className="app-text-metadata whitespace-nowrap">
            {display.name}
          </span>
          <Badge variant="outline" className="app-text-technical h-4 px-1.5 border-primary/20 bg-primary/5 text-primary rounded-md">
            {display.agentCount}
          </Badge>
          <ChevronDown className="w-3.5 h-3.5 text-muted-foreground/20 dark:text-muted-foreground/40 group-hover:text-primary transition-colors" />
        </button>

        {showSelector && (
          <div className="absolute bottom-full left-0 mb-3 w-80 bg-card backdrop-blur-3xl border border-border/60 dark:border-border rounded-[32px] shadow-3xl z-50 overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300 ring-1 ring-primary/5">
            <div className="p-6 border-b border-border/20 bg-background-soft/30 dark:bg-background-soft/60">
               <h3 className="app-text-label uppercase">Select Workflow</h3>
               <p className="app-text-metadata opacity-40 mt-1">Available Workflow Templates</p>
            </div>
            <div className="p-3 max-h-80 overflow-y-auto custom-scrollbar space-y-1.5">
               {workflows.map((wf) => (
                  <button
                    key={wf.id}
                    onClick={() => handleWorkflowSelect(wf)}
                    className={`w-full text-left p-4 rounded-2xl transition-all flex items-start justify-between gap-4 border ${selectedWorkflow?.id === wf.id ? 'bg-primary/5 border-primary/20 shadow-inner' : 'hover:bg-background-soft dark:hover:bg-secondary/20 border-transparent hover:border-border/20 dark:hover:border-border/40'}`}
                  >
                     <div className="min-w-0">
                        <div className="app-text-label truncate uppercase">{wf.name}</div>
                        <div className="app-text-metadata opacity-40 mt-0.5">{wf.description || 'Predefined task sequence'}</div>
                     </div>
                     {selectedWorkflow?.id === wf.id && (
                       <div className="p-1 rounded-full bg-primary/10 border border-primary/20">
                         <CheckCircle className="w-3.5 h-3.5 text-primary shrink-0" />
                       </div>
                     )}
                  </button>
               ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative" data-workflow-selector-open={showSelector ? 'true' : 'false'}>
      <div className="mb-4">
        {!compact && (
          <label className="block app-text-metadata opacity-60 mb-3 ml-1">Selected Workflow</label>
        )}
        <Card
          className={`cursor-pointer hover:bg-background-soft/40 dark:hover:bg-card/40 transition-all active:scale-[0.99] border-border/40 dark:border-border/60 rounded-[24px] overflow-hidden group shadow-sm hover:shadow-md ${compact ? 'max-w-[460px] mx-auto' : ''}`}
          onClick={() => setShowSelector(!showSelector)}
        >
          <CardContent className={`${compact ? 'p-3' : 'p-6'}`}>
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0 flex items-center gap-5">
                <div className="w-12 h-12 rounded-[20px] bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 shadow-inner">
                   <Layers className="w-6 h-6 text-primary opacity-60 dark:opacity-80" />
                </div>
                <div className="min-w-0">
                   <div className="flex items-center gap-3 min-w-0">
                    <h4 className={`app-text-label truncate uppercase ${compact ? 'text-[11px]' : ''}`}>{display.name}</h4>
                    {selectedWorkflow?.is_default && (
                      <Badge variant="default" className="app-text-technical bg-primary/10 text-primary border-primary/20">
                        DEFAULT
                      </Badge>
                    )}
                    <Badge variant="outline" className="app-text-technical border-border/40 dark:border-border/60 text-muted-foreground/40 dark:text-muted-foreground/70">
                      {display.agentCount} AGENTS
                    </Badge>
                  </div>
                  <p className={`mt-1.5 truncate font-semibold ${compact ? 'app-text-metadata opacity-40' : 'app-text-label opacity-60'}`}>
                    {display.description}
                  </p>
                </div>
              </div>
              <div className="p-2 rounded-xl bg-secondary/40 dark:bg-card/60 border border-border/20 dark:border-border/40 group-hover:border-primary/20 transition-colors">
                <ChevronDown className="w-4 h-4 text-muted-foreground/20 dark:text-muted-foreground/40 group-hover:text-primary transition-colors" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {showSelector && (
        <div className={`absolute top-full left-0 right-0 z-50 bg-card backdrop-blur-3xl border border-border/60 dark:border-border rounded-[40px] shadow-3xl overflow-hidden mt-3 animate-in fade-in slide-in-from-top-4 duration-500 ring-1 ring-primary/5 ${compact ? 'max-h-96' : 'max-h-[38rem]'}`}>
          <div className="p-8 border-b border-border/20 dark:border-border/40 bg-background-soft/40 dark:bg-background-soft/80">
            <div className="flex items-center justify-between">
              <div>
                 <h3 className="text-xl font-semibold text-foreground uppercase tracking-tight">Workflow Templates</h3>
                <p className="app-text-metadata opacity-40 mt-1.5">Select a workflow sequence for your task.</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={(e) => {
                  e.stopPropagation();
                  fetchWorkflows(0);
                }}
                disabled={loading}
                className="h-12 w-12 rounded-2xl bg-background-soft dark:bg-secondary border border-border/40 dark:border-border hover:text-primary transition-all active:scale-90"
                title="Refresh Workflows"
              >
                <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : 'opacity-40 dark:opacity-70'}`} />
              </Button>
            </div>
          </div>

          <div className="p-4 bg-background-soft/10 dark:bg-background-soft/20">
            <div className="relative mb-4 group">
               <input
                className={`w-full bg-background-soft dark:bg-secondary border-border/40 dark:border-border rounded-2xl px-5 py-4 focus:ring-1 focus:ring-primary/20 dark:focus:ring-primary/40 transition-all outline-none app-text-metadata placeholder:text-muted-foreground/20 dark:placeholder:text-muted-foreground/40 shadow-inner`}
                placeholder="Search workflows..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className="absolute right-5 top-1/2 -translate-y-1/2 p-1 rounded-lg bg-card border border-border/20">
                <div className="w-1.5 h-1.5 rounded-full bg-primary/40 dark:bg-primary/60 animate-pulse" />
              </div>
            </div>

            {loading ? (
              <div className="text-center py-20 flex flex-col items-center gap-4 text-muted-foreground/20 dark:text-muted-foreground/40">
                 <Loader2 className="w-10 h-10 animate-spin opacity-50 dark:opacity-80" />
                <p className="app-text-metadata">Loading templates...</p>
              </div>
            ) : workflows.length === 0 ? (
              <div className="text-center py-20">
                 <ZapOff className="w-12 h-12 mx-auto mb-4 text-muted-foreground/10 dark:text-muted-foreground/20" />
                <p className="app-text-metadata text-center opacity-40 uppercase">No available workflow templates found</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[24rem] overflow-y-auto custom-scrollbar p-1">
                {workflows
                  .filter((w) => {
                    const q = (search || '').trim().toLowerCase();
                    if (!q) return true;
                    return (w.name || '').toLowerCase().includes(q) || (w.description || '').toLowerCase().includes(q);
                  })
                  .map((workflow) => (
                    <Card
                      key={workflow.id}
                      className={`cursor-pointer group/item hover:bg-background-soft dark:hover:bg-secondary/40 transition-all active:scale-[0.99] border-border/40 dark:border-border rounded-[28px] shadow-sm transform transition-transform ${selectedWorkflow?.id === workflow.id ? 'bg-primary/5 border-primary/30 dark:border-primary/50 ring-1 ring-primary/20 dark:ring-primary/40' : ''
                        }`}
                      onClick={() => handleWorkflowSelect(workflow)}
                    >
                      <CardContent className="p-5">
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0 flex items-center gap-5">
                             <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${selectedWorkflow?.id === workflow.id ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' : 'bg-background-soft dark:bg-card border border-border/20 dark:border-border text-muted-foreground/20 dark:text-muted-foreground/40 group-hover/item:border-primary/40 group-hover/item:text-primary/60'}`}>
                               <Layers className="w-5 h-5" />
                             </div>
                             <div className="min-w-0">
                                <div className="flex items-center gap-3">
                                  <h4 className="app-text-label truncate uppercase">{workflow.name}</h4>
                                   {workflow.is_default && (
                                    <Badge variant="default" className="app-text-technical bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-none">
                                      RECOMMENDED
                                    </Badge>
                                  )}
                                </div>
                                <p className="app-text-metadata opacity-60 mt-1 line-clamp-1">
                                  {workflow.description || 'Automated task sequence'}
                                </p>
                             </div>
                          </div>
                           {selectedWorkflow?.id === workflow.id ? (
                            <div className="p-2 rounded-full bg-primary/10 border border-primary/30 dark:border-primary/50">
                              <CheckCircle className="w-4 h-4 text-primary" />
                            </div>
                          ) : (
                             <Badge variant="outline" className="app-text-technical border-border/20 dark:border-border text-muted-foreground/20 dark:text-muted-foreground/50 group-hover/item:text-primary/40 dark:group-hover/item:text-primary/70 group-hover/item:border-primary/10 transition-colors">
                               {normalizeSeq(workflow.agent_sequence).length || 0} AGENTS
                             </Badge>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
              </div>
            )
            }
          </div>
        </div>
      )}
    </div>
  );
}

export default WorkflowSelector;

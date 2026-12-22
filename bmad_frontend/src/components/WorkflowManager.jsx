import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { Separator } from './ui/separator';
import { ScrollArea } from './ui/scroll-area';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import {
  DndContext,
  closestCenter,
  rectIntersection,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  useDraggable,
  useDroppable,
  defaultDropAnimationSideEffects,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Plus,
  Trash2,
  GripVertical,
  Edit,
  Copy,
  MoreVertical,
  Save,
  X,
  RotateCcw,
  CheckCircle,
  Clock,
  Maximize2,
  Search,
  RefreshCw,
  Terminal,
  Layers,
  Shield,
  Zap,
  Cpu,
  Sparkles,
  ChevronRight,
  ChevronDown,
  Bot,
  Info,
  ArrowRight,
  Settings2,
  Workflow,
  ZapOff,
  LayoutGrid,
  List
} from 'lucide-react';
import { motion } from 'framer-motion';
import { API_BASE_URL, getApiUrl } from '../config/environment';
import { useAuth } from '../context/AuthContext';

// --- Category & Styling Constants ---
const EXPORT_CATEGORIES = {
  TECHNICAL: { label: 'Technical', color: 'emerald', icon: Terminal },
  STRATEGY: { label: 'Strategy', color: 'blue', icon: Layers },
  MANAGEMENT: { label: 'Management', color: 'amber', icon: Shield },
  RESEARCH: { label: 'Research', color: 'purple', icon: Search },
  CREATIVE: { label: 'Creative', color: 'pink', icon: Sparkles }
};

const AGENT_MAPPING = {
  devops: 'TECHNICAL', io8devops: 'TECHNICAL', developer: 'TECHNICAL', io8developer: 'TECHNICAL',
  io8_mcp_project: 'TECHNICAL', directory_structure: 'TECHNICAL', io8directory_structure: 'TECHNICAL',
  analyst: 'STRATEGY', io8analyst: 'STRATEGY', architect: 'STRATEGY', io8architect: 'STRATEGY', pm: 'MANAGEMENT',
  io8pm: 'MANAGEMENT', search: 'RESEARCH', io8search: 'RESEARCH'
};

const getAgentCategory = (name) => EXPORT_CATEGORIES[AGENT_MAPPING[name] || 'TECHNICAL'];

const parseMaybeJsonArray = (val, fallback = []) => {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try { const arr = JSON.parse(val); return Array.isArray(arr) ? arr : fallback; } catch { return fallback; }
  }
  return fallback;
};

// --- Sub-components ---

// Top-level connector for index 0 drops
const TopFlowConnector = ({ isDragOver }) => (
  <div className="flex flex-col items-center w-full relative transition-all duration-500 ease-out" style={{ height: isDragOver ? '60px' : '30px' }}>
    <div className={`w-[2px] h-full transition-all duration-500 ${
      isDragOver ? 'bg-primary/80 scale-x-[1.5]' : 'bg-transparent opacity-0'
    }`} />
    {isDragOver && (
      <div className="absolute inset-0 flex flex-col items-center justify-center animate-in fade-in zoom-in-95 duration-300">
        <div className="flex items-center gap-3 w-full px-12">
          <div className="flex-1 h-[1.5px] bg-gradient-to-r from-transparent to-primary/40 rounded-full" />
          <div className="app-text-metadata text-primary bg-primary/10 border border-primary/20 backdrop-blur-xl px-4 py-1.5 rounded-full shadow-[0_0_20px_rgba(var(--primary),0.1)]">
            Insert at Start
          </div>
          <div className="flex-1 h-[1.5px] bg-gradient-to-l from-transparent to-primary/40 rounded-full" />
        </div>
      </div>
    )}
  </div>
);

// Flow connection arrow between nodes — shows insertion indicator during drag
const FlowConnector = ({ isLast, onInsert, agents = {}, isDragOver, showPlus = true }) => {
  return (
    <div className="flex flex-col items-center w-full relative transition-all duration-500 ease-out" style={{ height: isLast && !isDragOver ? '30px' : '65px' }}>
      {/* Main connector line with pulsing gradient flow */}
      <div className={`w-[2px] h-full relative overflow-hidden transition-all duration-300 ${
        isDragOver ? 'bg-primary/40 scale-x-150' : 'bg-border/20'
      } ${isLast && !isDragOver ? 'opacity-0' : 'opacity-100'}`}>
        {!isLast && (
           <motion.div 
             animate={{ y: ['-100%', '200%'] }}
             transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
             className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-transparent via-primary/30 to-transparent"
           />
        )}
      </div>
      
      {/* Arrow head */}
      {!isLast && (
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex flex-col items-center">
            <ChevronDown className={`w-4 h-4 transition-all duration-300 ${isDragOver ? 'text-primary scale-125' : 'text-border/40'}`} />
        </div>
      )}

      {/* Insert button — shown on hover, centered on the line */}
      {showPlus && !isLast && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 group/plus-container">
          <Popover>
            <PopoverTrigger asChild>
              <div className="w-8 h-8 rounded-xl bg-card border border-border shadow-sm flex items-center justify-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all group/plus active:scale-90 opacity-0 group-hover/plus-container:opacity-100 hover:opacity-100 dark:bg-black/40 backdrop-blur-md">
                <Plus className="w-4 h-4 text-muted-foreground/60 transition-colors group-hover/plus:text-primary group-hover/plus:rotate-90 duration-500" />
              </div>
            </PopoverTrigger>
            <PopoverContent className="w-72 p-4 bg-card/95 backdrop-blur-2xl border border-border/40 shadow-2xl rounded-2xl space-y-3 border-t-2 border-t-primary">
              <div className="app-text-metadata opacity-40 px-1">Quick-Insert Agent</div>
              <ScrollArea className="h-64 pr-3 -mr-1">
                <div className="space-y-1.5 pb-2">
                  {Object.entries(agents).map(([name, agent]) => {
                    const cat = getAgentCategory(name);
                    const CatIcon = cat.icon;
                    return (
                      <button
                        key={name}
                        onClick={() => onInsert(name)}
                        className="w-full flex items-center gap-4 p-3 rounded-xl hover:bg-primary/[0.04] border border-transparent hover:border-primary/10 transition-all text-left group/item"
                      >
                        <div className={`p-2 rounded-[10px] bg-${cat.color}-500/10 text-${cat.color}-500 border border-${cat.color}-500/10 transition-transform group-hover/item:scale-110`}>
                          <CatIcon className="w-3.5 h-3.5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="app-text-label truncate group-hover:text-primary transition-colors">{agent.display_name || name}</div>
                          <div className={`app-text-technical text-${cat.color}-500/60 mt-0.5`}>{cat.label}</div>
                        </div>
                        <ArrowRight className="w-3 h-3 text-muted-foreground/10 group-hover:text-primary/40 group-hover:translate-x-1 transition-all" />
                      </button>
                    );
                  })}
                </div>
              </ScrollArea>
            </PopoverContent>
          </Popover>
        </div>
      )}

      {/* Drag-over insertion indicator glow */}
      {isDragOver && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none animate-in fade-in zoom-in-95 duration-300">
           <div className="w-full px-10 flex items-center gap-4">
              <div className="flex-1 h-[2px] bg-gradient-to-r from-transparent via-primary/50 to-primary rounded-full shadow-[0_0_15px_rgba(var(--primary),0.3)]" />
              <div className="app-text-metadata text-primary-foreground bg-primary px-4 py-2 rounded-full shadow-xl">
                Insert Agent
              </div>
              <div className="flex-1 h-[2px] bg-gradient-to-l from-transparent via-primary/50 to-primary rounded-full shadow-[0_0_15px_rgba(var(--primary),0.3)]" />
           </div>
        </div>
      )}
    </div>
  );
};


const LogicInspector = ({ 
  index, 
  agentName, 
  agentData, 
  configId, 
  temp, 
  availableConfigs, 
  availableTemps,
  onUpdateConfig, 
  onUpdateTemp,
  onEditHandoff 
}) => (
  <Popover>
    <PopoverTrigger asChild>
      <Button variant="ghost" size="icon" className="h-10 w-10 rounded-2xl hover:bg-secondary/60 flex-shrink-0 border border-border/20 transition-all active:scale-90">
        <Settings2 className="w-5 h-5 text-muted-foreground/40 hover:text-primary transition-colors" />
      </Button>
    </PopoverTrigger>
    <PopoverContent className="w-80 bg-card border border-border/40 p-6 shadow-xl rounded-2xl space-y-6 animate-in fade-in zoom-in-95 duration-200">
      <div className="flex items-center gap-4 pb-4 border-b border-border/10 -mx-6 -mt-6 px-6 pt-6 bg-secondary/5">
        <div className="p-2.5 rounded-xl bg-primary/5 text-primary border border-primary/10">
          <Settings2 className="w-4 h-4" />
        </div>
        <div>
          <div className="font-bold app-text-label text-foreground">Step {index + 1} Settings</div>
          <div className="app-text-technical text-muted-foreground/60">{agentName}</div>
        </div>
      </div>

      <div className="space-y-8 pt-2">
        <div className="space-y-2">
          <Label className="app-text-metadata">Model Configuration</Label>
          <div className="relative group">
            <select
              className="w-full bg-background-soft border-border/40 rounded-2xl px-5 py-4 app-text-label text-foreground focus:ring-1 focus:ring-primary/20 outline-none transition-all appearance-none cursor-pointer hover:border-primary/40 shadow-sm"
              value={configId || ''}
              onChange={(e) => onUpdateConfig(index, e.target.value ? parseInt(e.target.value) : null)}
            >
              <option value="">Default Model</option>
              {availableConfigs.map(c => (
                <option key={c.id} value={c.id}>{c.provider_name} — {c.model_name}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/20 pointer-events-none group-hover:text-primary transition-colors" />
          </div>
        </div>

        <div className="space-y-2">
          <Label className="app-text-metadata">Temperature</Label>
          <div className="relative group">
            <select
              className="w-full bg-background-soft border-border/40 rounded-2xl px-5 py-4 app-text-label text-foreground focus:ring-1 focus:ring-primary/20 outline-none transition-all appearance-none cursor-pointer hover:border-primary/40 shadow-sm"
              value={temp === null ? '' : String(temp)}
              onChange={(e) => onUpdateTemp(index, e.target.value === '' ? null : parseFloat(e.target.value))}
            >
              <option value="">Balanced (0.7)</option>
              {availableTemps.map(t => <option key={t.value} value={String(t.value)}>{t.label}</option>)}
            </select>
            <ChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/20 pointer-events-none group-hover:text-primary transition-colors" />
          </div>
        </div>

        <div className="space-y-2">
          <Label className="app-text-metadata">Stage Instructions</Label>
          <Textarea 
            className="bg-background-soft border-border/40 app-text-label min-h-[120px] rounded-xl focus:ring-1 focus:ring-primary/20 transition-all resize-none p-4 placeholder:text-muted-foreground/30 font-medium text-foreground/80 leading-relaxed"
            value={agentData?.handoff_prompt || ''}
            onChange={(e) => onEditHandoff(agentName, e.target.value)}
            placeholder="Specify instructions for this workflow stage..."
          />
        </div>
      </div>
    </PopoverContent>
  </Popover>
);

// Canvas drop zone — makes the entire builder area a valid drop target for library items
const CanvasDropZone = ({ children, isOver }) => {
  const { setNodeRef } = useDroppable({ id: 'canvas-drop-zone' });
  return (
    <div 
      ref={setNodeRef} 
      className={`flex-1 overflow-y-auto p-16 custom-scrollbar transition-colors duration-200 ${isOver ? 'bg-primary/[0.02]' : ''}`}
    >
      {children}
    </div>
  );
};

const DraggableLibraryItem = ({ name, agent, onClick }) => {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `library-${name}`,
    data: { name, type: 'library' }
  });

  const cat = getAgentCategory(name);

  return (
    <div 
       ref={setNodeRef}
       {...listeners}
       {...attributes}
       onClick={onClick}
       className={`group relative p-4 rounded-xl border border-border/40 bg-card/40 hover:bg-card hover:border-primary/30 transition-all duration-300 cursor-grab active:cursor-grabbing shadow-sm hover:shadow-md select-none ${
         isDragging 
           ? 'opacity-30 grayscale scale-[0.97] border-dashed border-primary/20' 
           : ''
       }`}
    >
       {/* Drag hint tooltip — only shows on hover, not during drag */}
       {!isDragging && (
         <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-primary/90 backdrop-blur-md text-primary-foreground text-[10px] font-bold px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-all duration-300 whitespace-nowrap pointer-events-none z-10 tracking-wider uppercase shadow-lg shadow-primary/20 translate-y-1 group-hover:translate-y-0">
           Click to add · Drag to place
         </div>
       )}
       <div className="flex items-center gap-3 mb-1">
          <div className={`p-2 rounded-lg bg-${cat.color}-500/10 text-${cat.color}-500 border border-${cat.color}-500/10`}>
            <cat.icon className="w-3.5 h-3.5" />
          </div>
          <div className="flex-1 min-w-0">
             <div className="app-text-label truncate group-hover:text-primary transition-colors">{agent.display_name || name}</div>
             <div className="app-text-technical text-muted-foreground/50">{cat.label}</div>
          </div>
          {/* Drag handle icon — visible on hover */}
          <GripVertical className="w-4 h-4 text-muted-foreground/20 group-hover:text-muted-foreground/50 transition-colors flex-shrink-0" />
       </div>
       <p className="app-text-metadata opacity-60 leading-relaxed line-clamp-2 mt-2">{agent.description || 'Specialized AI agent ready for deployment.'}</p>
    </div>
  );
};

// Compact flow node card
const WorkflowNode = ({ 
  agentName, 
  index, 
  id, 
  agents, 
  configId, 
  temp, 
  availableConfigs,
  availableTemps,
  onRemove,
  onUpdateConfig,
  onUpdateTemp,
  onEditHandoff,
  onInsert,
  isLast,
  allAgents = {},
  isDragOver = false
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const category = getAgentCategory(agentName);
  const Icon = category.icon;

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 1
  };

  return (
    <div ref={setNodeRef} style={style} className="w-full flex flex-col items-center group">
      <motion.div
        layout
        className={`w-full max-w-2xl relative transition-all duration-200 ${
          isDragging ? 'opacity-0 pointer-events-none' : ''
        }`}
      >
        {/* Node card */}
        <div className={`flex items-center gap-0 rounded-2xl border transition-all duration-200 overflow-hidden ${
          isDragging
            ? 'opacity-0'
            : 'bg-card border-border/40 hover:border-primary/30 hover:shadow-[0_0_0_1px_hsl(var(--primary)/0.1),0_8px_24px_-4px_rgba(0,0,0,0.08)] shadow-sm'
        }`}>
          {/* Step number badge — colored left accent */}
          <div className={`flex-shrink-0 flex flex-col items-center justify-center self-stretch px-5 bg-${category.color}-500/8 border-r border-${category.color}-500/15`}>
            <div className={`w-9 h-9 rounded-xl bg-${category.color}-500/20 border border-${category.color}-500/30 flex items-center justify-center mb-1.5`}>
              <Icon className={`w-4 h-4 text-${category.color}-500`} />
            </div>
            <div className={`app-text-technical text-${category.color}-500/70`}>{String(index + 1).padStart(2, '0')}</div>
          </div>

          {/* Main content */}
          <div className="flex-1 min-w-0 px-5 py-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className={`app-text-technical text-${category.color}-600/80`}>{category.label}</span>
                  {configId && (
                    <span className="app-text-technical text-muted-foreground/60 bg-secondary/80 px-1.5 py-0.5 rounded-md border border-border/40">
                      {availableConfigs.find(c => c.id === configId)?.model_name}
                    </span>
                  )}
                  {temp !== null && (
                    <span className="app-text-technical text-amber-600/80 bg-amber-500/10 px-1.5 py-0.5 rounded-md border border-amber-500/20">
                      T:{temp}
                    </span>
                  )}
                </div>
                <div className="app-text-label font-bold text-foreground truncate leading-snug group-hover:text-primary transition-colors duration-200">
                  {agents[agentName]?.display_name || agentName}
                </div>
              </div>

              {/* Actions — slide in on hover */}
              <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 translate-x-2 group-hover:translate-x-0 transition-all duration-300 flex-shrink-0">
                <LogicInspector
                  index={index}
                  agentName={agentName}
                  agentData={agents[agentName]}
                  configId={configId}
                  temp={temp}
                  availableConfigs={availableConfigs}
                  availableTemps={availableTemps}
                  onUpdateConfig={onUpdateConfig}
                  onUpdateTemp={onUpdateTemp}
                  onEditHandoff={onEditHandoff}
                />
                <button
                  onClick={() => onRemove(index)}
                  className="h-8 w-8 rounded-xl flex items-center justify-center text-muted-foreground/20 hover:text-red-500 hover:bg-red-500/8 transition-all border border-transparent hover:border-red-500/20 active:scale-90"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                {/* Drag handle */}
                <div
                  className="h-8 w-8 rounded-xl flex items-center justify-center text-muted-foreground/20 hover:text-primary hover:bg-primary/8 transition-all cursor-grab active:cursor-grabbing border border-transparent hover:border-primary/20"
                  {...attributes}
                  {...listeners}
                >
                  <GripVertical className="w-4 h-4" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <FlowConnector
        isLast={isLast}
        onInsert={(agentName) => onInsert(index + 1, agentName)}
        agents={allAgents}
        isDragOver={isDragOver}
      />
    </div>
  );
};


// --- Main WorkflowManager Component ---

export default function WorkflowManager({ 
  agents: initialAgents, 
  onSubViewChange,
  onWorkflowSelect 
}) {
  const { user, getAuthHeader } = useAuth();
  const [workflows, setWorkflows] = useState([]);
  const isSuperadmin = user?.role === 'SUPERADMIN';
  const [agents, setAgents] = useState(initialAgents || {});
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showEditor, setShowEditor] = useState(false);
  const [editingWorkflow, setEditingWorkflow] = useState(null);
  const [notification, setNotification] = useState(null);

  // Sync with parent navigation
  useEffect(() => {
    if (showEditor) {
      onSubViewChange?.({
        name: 'Workflow Editor',
        onBack: () => {
          setShowEditor(false);
          setEditingWorkflow(null);
        }
      });
    } else {
      onSubViewChange?.(null);
    }
  }, [showEditor, onSubViewChange]);

  // Workflow Editor State
  const [wfName, setWfName] = useState('');
  const [wfDesc, setWfDesc] = useState('');
  const [agentSequence, setAgentSequence] = useState([]);
  const [agentConfigIds, setAgentConfigIds] = useState([]);
  const [agentTemperatures, setAgentTemperatures] = useState([]);
  const [availableConfigs, setAvailableConfigs] = useState([]);
  const [agentSearchQuery, setAgentSearchQuery] = useState('');
  const [activeId, setActiveId] = useState(null);
  const [toolboxCategory, setToolboxCategory] = useState('ALL');
  const [isCanvasOver, setIsCanvasOver] = useState(false);
  const [dragOverIndex, setDragOverIndex] = useState(null); // tracks which connector should show drop indicator

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const availableTemps = [
    { value: 0.0, label: 'Deterministic (0.0)' },
    { value: 0.5, label: 'Balanced (0.5)' },
    { value: 0.7, label: 'Creative (0.7)' },
    { value: 1.0, label: 'Diverse (1.0)' },
  ];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [wRes, aRes, cRes] = await Promise.all([
        fetch(`${API_BASE_URL}/workflows`, { headers: { ...getAuthHeader() } }),
        fetch(`${API_BASE_URL}/agents/prompts`, { headers: { ...getAuthHeader() } }),
        fetch(`${API_BASE_URL}/llm/config`, { headers: { ...getAuthHeader() } })
      ]);
      if (wRes.ok) setWorkflows((await wRes.json()).workflows || []);
      if (aRes.ok) setAgents((await aRes.json()).agents || {});
      if (cRes.ok) setAvailableConfigs(await cRes.json());
    } catch (err) {
      // showNotification('Communication bridge failure', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const handleCreateWorkflow = () => {
    setEditingWorkflow(null);
    setWfName('');
    setWfDesc('');
    setAgentSequence([]);
    setAgentConfigIds([]);
    setAgentTemperatures([]);
    setShowEditor(true);
  };

  const handleEditWorkflow = (wf) => {
    setEditingWorkflow(wf);
    setWfName(wf.name || '');
    setWfDesc(wf.description || '');
    
    const seq = parseMaybeJsonArray(wf.agent_sequence);
    const configs = parseMaybeJsonArray(wf.agent_config_ids, Array(seq.length).fill(null));
    const temps = parseMaybeJsonArray(wf.agent_temperatures, Array(seq.length).fill(null));
    
    setAgentSequence(seq);
    setAgentConfigIds(configs);
    setAgentTemperatures(temps);
    setShowEditor(true);
  };

  const handleSaveWorkflow = async () => {
    if (!wfName) return showNotification('Workflow name required', 'error');
    
    const payload = {
      name: wfName,
      description: wfDesc,
      agent_sequence: JSON.stringify(agentSequence),
      agent_config_ids: JSON.stringify(agentConfigIds),
      agent_temperatures: JSON.stringify(agentTemperatures),
      is_default: editingWorkflow?.is_default || false
    };

    const isForking = !isSuperadmin && editingWorkflow?.is_template;
    
    try {
      const url = (editingWorkflow && !isForking) ? `${API_BASE_URL}/workflows/${editingWorkflow.id}` : `${API_BASE_URL}/workflows`;
      const method = (editingWorkflow && !isForking) ? 'PUT' : 'POST';
      
      const savePayload = {
        ...payload,
        name: isForking ? `${wfName} (Custom)` : wfName,
        is_template: false, // User created workflows are never templates
        is_default: isSuperadmin ? payload.is_default : false
      };

      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          ...getAuthHeader()
        },
        body: JSON.stringify(savePayload)
      });
      if (res.ok) {
        showNotification('Workflow saved successfully', 'success');
        setShowEditor(false);
        fetchData();
      }
    } catch (err) {
      showNotification('Save operation failed', 'error');
    }
  };

  const handleDeleteWorkflow = async (id) => {
    if (!confirm('Are you sure you want to delete this workflow?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/workflows/${id}`, { 
        method: 'DELETE',
        headers: { ...getAuthHeader() }
      });
      if (res.ok) {
        showNotification('Workflow deleted successfully', 'success');
        fetchData();
      }
    } catch (err) { 
      // showNotification('Deletion failed', 'error');
    }
  };

  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const activeIdStr = active.id.toString();
    const overIdStr = over.id.toString();

    // Handle Drag from Library sidebar
    if (activeIdStr.startsWith('library-')) {
      // Use data attached to draggable instead of parsing id string
      const agentName = active.data.current?.name;
      if (!agentName) return;

      // Determine insertion index
      let targetIndex = agentSequence.length; // default: append
      if (overIdStr.startsWith('step-')) {
        targetIndex = parseInt(overIdStr.replace('step-', ''), 10);
      }

      const nextSeq = [...agentSequence];
      const nextConfigs = [...agentConfigIds];
      const nextTemps = [...agentTemperatures];
      
      nextSeq.splice(targetIndex, 0, agentName);
      nextConfigs.splice(targetIndex, 0, null);
      nextTemps.splice(targetIndex, 0, null);
      
      setAgentSequence(nextSeq);
      setAgentConfigIds(nextConfigs);
      setAgentTemperatures(nextTemps);
      return;
    }

    // Handle Reorder within canvas (both IDs start with 'step-')
    if (activeIdStr.startsWith('step-') && overIdStr.startsWith('step-') && activeIdStr !== overIdStr) {
      const oldIndex = parseInt(activeIdStr.replace('step-', ''), 10);
      const newIndex = parseInt(overIdStr.replace('step-', ''), 10);
      
      if (!isNaN(oldIndex) && !isNaN(newIndex)) {
        setAgentSequence(items => arrayMove(items, oldIndex, newIndex));
        setAgentConfigIds(items => arrayMove(items, oldIndex, newIndex));
        setAgentTemperatures(items => arrayMove(items, oldIndex, newIndex));
      }
    }
  };

  const addAgentToChain = (agentName) => {
    setAgentSequence([...agentSequence, agentName]);
    setAgentConfigIds([...agentConfigIds, null]);
    setAgentTemperatures([...agentTemperatures, null]);
  };

  const removeAgentFromChain = (index) => {
    setAgentSequence(agentSequence.filter((_, i) => i !== index));
    setAgentConfigIds(agentConfigIds.filter((_, i) => i !== index));
    setAgentTemperatures(agentTemperatures.filter((_, i) => i !== index));
  };

  const handleEditHandoff = async (agentName, text) => {
    setAgents(prev => ({
      ...prev,
      [agentName]: { ...prev[agentName], handoff_prompt: text }
    }));
    await fetch(`${API_BASE_URL}/agents/handoff/${agentName}`, {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify({ handoff_prompt: text })
    });
  };

  if (showEditor) {
    return (
      <DndContext 
        sensors={sensors} 
        collisionDetection={rectIntersection} 
        onDragStart={handleDragStart} 
        onDragOver={(event) => {
          const { active, over } = event;
          const isLibDrag = active.id.toString().startsWith('library-');
          if (isLibDrag && over) {
            setIsCanvasOver(true);
            if (over.id.toString().startsWith('step-')) {
              const stepIdx = parseInt(over.id.toString().replace('step-', ''), 10);
              // We want to highlight the connector BELOW the item we are hovering if we want to insert after it
              // Or highlight the connector ABOVE it. 
              // Let's go with: if you hover Step N, you are inserting BEFORE Step N.
              // So we highlight the connector of Step N-1.
              setDragOverIndex(stepIdx - 1);
            } else {
              // Hovering canvas background — append to end
              setDragOverIndex(agentSequence.length - 1);
            }
          } else {
            setIsCanvasOver(false);
            setDragOverIndex(null);
          }
        }}
        onDragEnd={(event) => {
          setIsCanvasOver(false);
          setDragOverIndex(null);
          handleDragEnd(event);
        }}
        onDragCancel={() => {
          setActiveId(null);
          setIsCanvasOver(false);
          setDragOverIndex(null);
        }}
      >
        <motion.div 
          initial={{ opacity: 0, scale: 0.99 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex h-[calc(100vh-180px)] min-h-0 overflow-hidden rounded-2xl border border-border/40 backdrop-blur-3xl selection:bg-primary/30"
          style={{ background: 'radial-gradient(circle at center, hsl(var(--background)) 0%, hsl(var(--background-soft)/0.6) 100%)' }}
        >
        {/* Toolbox Sidebar — expert units */}
        <div className="w-[340px] border-r border-border/20 flex flex-col bg-background-soft/60 backdrop-blur-2xl h-full min-h-0">
           <div className="p-8 pb-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2.5 bg-primary/10 rounded-xl border border-primary/20"><LayoutGrid className="w-4 h-4 text-primary" /></div>
                <h3 className="text-xl font-bold text-foreground">
                  Agents
                </h3>
              </div>
               <p className="app-text-metadata opacity-40">Add agents to your workflow sequence.</p>
               
               <div className="mt-6 relative">
                 <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/30" />
                 <input 
                   value={agentSearchQuery}
                   onChange={e => setAgentSearchQuery(e.target.value)}
                   className="w-full bg-background/50 border border-border/20 rounded-xl h-10 pl-10 pr-4 app-text-label focus:outline-none focus:ring-2 focus:ring-primary/20 placeholder:text-muted-foreground/20 transition-all shadow-sm"
                   placeholder="Search agents..."
                 />
               </div>
            </div>
           
           <div className="px-8 pb-8 overflow-hidden flex flex-col flex-1 min-h-0">
              <div className="flex flex-wrap gap-2 mb-8">
                 <button 
                   onClick={() => setToolboxCategory('ALL')}
                   className={`px-3 py-1.5 rounded-lg app-text-metadata transition-all border ${toolboxCategory === 'ALL' ? 'bg-primary/10 text-primary border-primary/20 shadow-sm ring-2 ring-primary/5 font-bold' : 'bg-background-soft text-muted-foreground/50 border-border/40 hover:text-foreground hover:bg-secondary/40'}`}
                 >
                   All
                 </button>
                 {Object.entries(EXPORT_CATEGORIES).map(([key, cat]) => (
                   <button 
                     key={key} 
                     onClick={() => setToolboxCategory(key)}
                     className={`px-3 py-1.5 rounded-lg app-text-technical flex items-center gap-2 transition-all border ${toolboxCategory === key ? `bg-card text-foreground border-primary/40 shadow-sm ring-2 ring-primary/10 active:scale-95` : 'bg-background-soft text-muted-foreground/40 border-border/40 hover:text-foreground hover:bg-secondary/40'}`}
                   >
                     <div className={`w-1.5 h-1.5 rounded-full bg-${cat.color}-500`} />
                     {cat.label}
                   </button>
                 ))}
              </div>

              <ScrollArea className="flex-1 -mr-2 pr-4 min-h-0">
                <div className="space-y-3 pb-8">
                  {Object.entries(agents)
                    .filter(([name, agent]) => {
                      const cat = AGENT_MAPPING[name] || 'TECHNICAL';
                      const matchesCategory = toolboxCategory === 'ALL' || cat === toolboxCategory;
                      const matchesSearch = name.toLowerCase().includes(agentSearchQuery.toLowerCase()) || 
                                          (agent.display_name && agent.display_name.toLowerCase().includes(agentSearchQuery.toLowerCase()));
                      return matchesCategory && matchesSearch;
                    })
                    .map(([name, agent]) => (
                      <DraggableLibraryItem
                        key={name}
                        name={name}
                        agent={agent}
                        onClick={() => addAgentToChain(name)}
                      />
                    ))
                  }
                </div>
              </ScrollArea>
            </div>
         </div>

         {/* Builder Canvas — workflow sequence */}
         <div className="flex-1 flex flex-col min-w-0" style={{
           backgroundImage: 'radial-gradient(circle, hsl(var(--border)/0.7) 1px, transparent 1px)',
           backgroundSize: '28px 28px',
           backgroundColor: 'hsl(var(--background))'
         }}>
           <header className="h-20 border-b border-border/10 flex items-center justify-between px-10 bg-background/80 backdrop-blur-md z-10">
              <div className="flex items-center gap-5 min-w-0">
                 <div className="w-10 h-10 rounded-xl bg-primary/5 border border-primary/10 flex items-center justify-center text-primary">
                   <Workflow className="w-5 h-5" />
                 </div>
                 <div className="flex-1 min-w-0 space-y-0.5">
                    <input 
                      value={wfName}
                      onChange={e => setWfName(e.target.value)}
                      className="bg-transparent border-none text-2xl font-black text-foreground focus:outline-none p-0 w-full placeholder:text-muted-foreground/20 tracking-tight"
                      placeholder="Workflow Name..."
                    />
                    <input 
                      value={wfDesc}
                      onChange={e => setWfDesc(e.target.value)}
                      className="bg-transparent border-none app-text-label text-muted-foreground/80 focus:outline-none p-0 w-full placeholder:text-muted-foreground/30 leading-relaxed"
                      placeholder="Workflow description..."
                    />
                 </div>
              </div>

              <div className="flex items-center gap-4">
                 <Button variant="ghost" onClick={() => setShowEditor(false)} className="h-10 px-6 rounded-xl app-text-metadata text-muted-foreground/60 hover:text-foreground">Cancel</Button>
                 <Button onClick={handleSaveWorkflow} className={`${!isSuperadmin && editingWorkflow?.is_template ? 'bg-amber-600 hover:bg-amber-500' : 'bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20'} font-bold h-10 px-6 rounded-xl shadow-sm active:scale-95 transition-all app-text-metadata`}>
                   {!isSuperadmin && editingWorkflow?.is_template ? (
                     <><Copy className="w-4 h-4 mr-2" /> Fork & Customize</>
                   ) : (
                     <><Save className="w-4 h-4 mr-2" /> Save Workflow</>
                   )}
                 </Button>
              </div>
           </header>

           <CanvasDropZone isOver={isCanvasOver && activeId?.toString().startsWith('library-')}>
             <div className="max-w-3xl mx-auto">
                    <SortableContext items={agentSequence.map((_, i) => `step-${i}`)} strategy={verticalListSortingStrategy}>
                       <TopFlowConnector isDragOver={dragOverIndex === -1 && !!activeId?.toString().startsWith('library-')} />
                       
                       <div className="flex flex-col gap-0 items-center">
                    {agentSequence.length === 0 ? (
                      <div
                        onClick={() => addAgentToChain('developer')}
                        className={`w-full flex flex-col items-center justify-center rounded-[32px] py-28 px-12 transition-all duration-500 cursor-pointer border-2 border-dashed group/empty relative overflow-hidden ${
                          isCanvasOver && activeId?.toString().startsWith('library-')
                            ? 'border-primary/50 bg-primary/[0.04] shadow-[0_0_50px_rgba(var(--primary),0.05)]'
                            : 'border-border/20 hover:border-primary/30 hover:bg-primary/[0.02]'
                        }`}
                      >
                        {/* Background glow effect */}
                        {isCanvasOver && activeId?.toString().startsWith('library-') && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-primary/5 blur-3xl -z-10"
                          />
                        )}

                        <div className={`w-24 h-24 rounded-3xl flex items-center justify-center mb-8 transition-all duration-500 ${
                          isCanvasOver && activeId?.toString().startsWith('library-')
                            ? 'bg-primary/20 border-2 border-primary/40 shadow-[0_0_30px_rgba(var(--primary),0.3)] scale-110'
                            : 'bg-secondary/40 border border-border/10 group-hover/empty:scale-105'
                        }`}>
                          {isCanvasOver && activeId?.toString().startsWith('library-') ? (
                            <ArrowRight className="w-10 h-10 text-primary animate-bounce overflow-visible" />
                          ) : (
                            <Workflow className="w-10 h-10 text-muted-foreground/10 group-hover/empty:text-primary/20 transition-colors" />
                          )}
                        </div>
                        <h4 className="text-3xl font-black text-foreground mb-4 tracking-tight">
                          {isCanvasOver && activeId?.toString().startsWith('library-') ? 'Drop to start workflow' : 'Build your sequence'}
                        </h4>
                        <p className="app-subtext-prominent text-center max-w-sm">
                          {isCanvasOver && activeId?.toString().startsWith('library-')
                            ? 'Release here to deploy this agent as the foundation of your workflow.'
                            : 'Drag agents from the library to start building your automated pipeline.'}
                        </p>
                      </div>
                    ) : (
                            agentSequence.map((name, i) => (
                              <WorkflowNode 
                                key={`step-${i}`}
                                id={`step-${i}`}
                                agentName={name}
                                index={i}
                                agents={agents}
                                configId={agentConfigIds[i]}
                                temp={agentTemperatures[i]}
                                availableConfigs={availableConfigs}
                                availableTemps={availableTemps}
                                onRemove={removeAgentFromChain}
                                onUpdateConfig={(idx, val) => {
                                  const next = [...agentConfigIds];
                                  next[idx] = val;
                                  setAgentConfigIds(next);
                                }}
                                onUpdateTemp={(idx, val) => {
                                  const next = [...agentTemperatures];
                                  next[idx] = val;
                                  setAgentTemperatures(next);
                                }}
                                onEditHandoff={handleEditHandoff}
                                onInsert={(insertIndex, agentName) => {
                                  const nextSeq = [...agentSequence];
                                  const nextConfigs = [...agentConfigIds];
                                  const nextTemps = [...agentTemperatures];
                                  nextSeq.splice(insertIndex, 0, agentName);
                                  nextConfigs.splice(insertIndex, 0, null);
                                  nextTemps.splice(insertIndex, 0, null);
                                  setAgentSequence(nextSeq);
                                  setAgentConfigIds(nextConfigs);
                                  setAgentTemperatures(nextTemps);
                                }}
                                isLast={i === agentSequence.length - 1}
                                allAgents={agents}
                                isDragOver={dragOverIndex === i && !!activeId?.toString().startsWith('library-')}
                              />
                            ))
                          )}
                       </div>
                    </SortableContext>
             </div>
           </CanvasDropZone>
        </div>

         <DragOverlay dropAnimation={{
            sideEffects: defaultDropAnimationSideEffects({
              styles: { active: { opacity: '0.3' } },
            }),
         }}>
          {activeId ? (
            activeId.toString().startsWith('library-') ? (() => {
              const libName = activeId.toString().slice('library-'.length);
              const libAgent = agents[libName];
              const libCat = getAgentCategory(libName);
              const LibIcon = libCat.icon;
              return (
                <div style={{ 
                  boxShadow: '0 30px 100px -10px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.15)',
                  transform: 'rotate(2deg) scale(1.08)'
                }} className="w-80 rounded-[28px] overflow-hidden pointer-events-none ring-1 ring-white/20">
                  <div className={`h-2 w-full bg-gradient-to-r from-${libCat.color}-400 via-${libCat.color}-500 to-${libCat.color}-400 animate-pulse`} />
                  <div className="bg-card/95 backdrop-blur-3xl px-6 py-5">
                    <div className="flex items-center gap-4 mb-3">
                      <div className={`p-2.5 rounded-xl bg-${libCat.color}-500/20 text-${libCat.color}-400 border border-${libCat.color}-500/20 shadow-inner`}>
                        <LibIcon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="app-text-label font-black text-foreground truncate leading-tight tracking-tight">{libAgent?.display_name || libName}</div>
                        <div className={`app-text-technical text-${libCat.color}-500/80 mt-1`}>{libCat.label}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 bg-primary/90 px-4 py-2.5 rounded-xl mt-4 shadow-lg shadow-primary/20">
                      <div className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                      <span className="app-text-metadata text-white">Release to Build</span>
                    </div>
                  </div>
                </div>
              );
            })() : (() => {
              const nodeIdx = parseInt(activeId.toString().replace('step-', ''), 10);
              const nodeName = agentSequence[nodeIdx];
              const nodeCat = getAgentCategory(nodeName);
              const NodeIcon = nodeCat.icon;
              return (
                <div style={{ 
                  boxShadow: '0 30px 120px -20px rgba(0,0,0,0.6)',
                  transform: 'rotate(1deg) scale(0.98)'
                }} className="w-[500px] rounded-[28px] overflow-hidden pointer-events-none border border-white/10 ring-1 ring-primary/30">
                  <div className="bg-card/90 backdrop-blur-3xl px-8 py-6">
                    <div className="flex items-center gap-5">
                      <div className={`p-3 rounded-2xl bg-${nodeCat.color}-500/20 text-${nodeCat.color}-400 border border-${nodeCat.color}-500/20`}>
                        <NodeIcon className="w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <div className="app-text-metadata opacity-40 mb-1">Reordering Step {nodeIdx + 1}</div>
                        <div className="text-lg font-black text-foreground truncate tracking-tight">{agents[nodeName]?.display_name || nodeName}</div>
                      </div>
                      <GripVertical className="w-6 h-6 text-primary/40" />
                    </div>
                  </div>
                </div>
              );
            })()
          ) : null}
         </DragOverlay>
       </motion.div>
      </DndContext>
    );
  }

  return (
    <div className="space-y-20 pb-32">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-12 py-10 border-b border-border/40 dark:border-border/10 font-sans">
         <div className="space-y-2">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-xl bg-primary/5 border border-primary/10 flex items-center justify-center">
                <Workflow className="w-4 h-4 text-primary opacity-80" />
              </div>
              <span className="app-text-metadata">Workflows</span>
            </div>
            <h2 className="text-3xl font-bold text-foreground">Workflow Management</h2>
            <p className="app-text-metadata opacity-60 max-w-xl leading-relaxed">
               Build and manage multi-step automation sequences for your agents.
            </p>
         </div>
         
         <div className="flex items-center gap-3 bg-secondary/20 p-2.5 rounded-2xl border border-border/40">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
              <Input 
                placeholder="Search workflows..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-10 w-64 bg-card border-border/20 rounded-xl h-10 app-text-metadata shadow-sm"
              />
            </div>
            <Button 
              onClick={handleCreateWorkflow} 
              className="bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 font-bold px-5 h-10 rounded-xl shadow-sm active:scale-95 transition-all app-text-metadata"
            >
              <Plus className="w-4 h-4 mr-2" /> Create Workflow
            </Button>
         </div>
      </div>

      {notification && (
        <Alert className="bg-primary border-none text-primary-foreground rounded-xl shadow-lg p-4 mb-8">
           <AlertDescription className="app-text-metadata">{notification.message}</AlertDescription>
        </Alert>
      )}

      {/* Gallery Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
         {loading ? (
            Array(6).fill(0).map((_, i) => (
              <div key={i} className="aspect-[4/3] rounded-2xl bg-secondary/10 animate-pulse border border-border/10" />
            ))
         ) : workflows.length === 0 ? (
           <div className="col-span-full py-32 text-center flex flex-col items-center bg-secondary/5 rounded-2xl border border-border/20 border-dashed">
              <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mb-6">
                <Workflow className="w-8 h-8 text-muted-foreground/20" />
              </div>
              <h3 className="text-xl font-semibold text-foreground/30 mb-2">No workflows found</h3>
              <p className="app-text-metadata opacity-40 text-center max-w-xs leading-relaxed">Create your first automated workflow to get started.</p>
           </div>  
         ) : workflows
          .filter(wf => wf.name.toLowerCase().includes(searchQuery.toLowerCase()))
          .map(wf => {
             const sequence = parseMaybeJsonArray(wf.agent_sequence);
             return (
                <div 
                  key={wf.id}
                  className="group relative flex flex-col bg-card border border-border/60 rounded-2xl transition-all duration-300 overflow-hidden hover:shadow-md hover:-translate-y-1"
                >
                  {/* Card Header */}
                  <div className="p-8 pb-6 flex items-start justify-between">
                      <div className="flex items-center gap-5">
                         <div className="w-12 h-12 rounded-xl bg-background-soft border border-border/60 flex items-center justify-center text-muted-foreground/30 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                            <Workflow className="w-6 h-6" />
                         </div>
                         <div className="min-w-0">
                            <div className="flex items-center gap-2">
                               <h3 className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors truncate">{wf.name}</h3>
                               {wf.is_template && (
                                  <Badge variant="outline" className="bg-amber-500/5 text-amber-500 border-amber-500/10 app-text-technical px-1.5 py-0">
                                     CORE
                                  </Badge>
                               )}
                            </div>
                            <div className="app-text-technical text-muted-foreground/40 flex items-center gap-3 mt-1">
                               <span className="flex items-center gap-1.5"><Layers className="w-3 h-3 opacity-50" /> {sequence.length} Steps</span>
                               {wf.is_default && <span className="text-blue-500 bg-blue-500/5 px-2 py-0.5 rounded-md border border-blue-500/10">Default</span>}
                            </div>
                         </div>
                      </div>
                   </div>

                  {/* Card Body */}
                   <div className="px-8 flex-1">
                       <p className="app-text-metadata opacity-60 line-clamp-2 leading-relaxed min-h-[36px] mb-6">
                         {wf.description || 'Automated multi-agent execution workflow.'}
                      </p>
                      <div className="space-y-3 mb-6">
                         <div className="app-text-technical text-muted-foreground/40 flex items-center justify-between pb-1.5 border-b border-border/10">
                            <span>Sequence</span>
                            <ChevronDown className="w-3 h-3 opacity-30" />
                         </div>
                        <div className="space-y-2">
                           {sequence.slice(0, 3).map((agentName, idx) => {
                              const cat = getAgentCategory(agentName);
                              const agent = agents[agentName];
                              return (
                                <div key={idx} className="flex items-center gap-4 p-3 rounded-2xl bg-secondary/10 dark:bg-black/20 border border-border/10 dark:border-border/20 shadow-sm transition-all hover:bg-secondary/20 dark:hover:bg-black/40">
                                   <div className={`p-2 rounded-xl bg-${cat.color}-500/5 dark:bg-${cat.color}-500/10 border border-${cat.color}-500/10`}>
                                     <cat.icon className={`w-3.5 h-3.5 text-${cat.color}-600 dark:text-${cat.color}-400`} />
                                   </div>
                                    <span className="app-text-technical text-foreground/70 truncate">{agent?.display_name || agentName}</span>
                                   <div className="ml-auto app-text-technical text-muted-foreground/20 dark:text-muted-foreground/40">Step {idx + 1}</div>
                                </div>
                              );
                           })}
                            {sequence.length > 3 && (
                              <div className="app-text-metadata pl-11 pt-1 opacity-40">
                                ... and {sequence.length - 3} more steps
                              </div>
                            )}
                        </div>
                     </div>
                  </div>

                   {/* Card Footer */}
                   <div className="px-8 py-5 mt-auto border-t border-border/10 bg-secondary/5 flex items-center justify-between">
                     <div className="flex -space-x-3">
                        {sequence.slice(0, 5).map((name, i) => {
                           const cat = getAgentCategory(name);
                           return (
                             <div key={i} title={name} className={`w-10 h-10 rounded-[14px] border-[4px] border-card bg-card dark:bg-black p-0.5 shadow-sm group-hover:rotate-12 transition-transform duration-500`}>
                                <div className={`w-full h-full rounded-[10px] bg-${cat.color}-500/10 dark:bg-${cat.color}-500/20 text-${cat.color}-600 dark:text-${cat.color}-400 flex items-center justify-center border border-${cat.color}-500/10`}>
                                  <cat.icon className="w-4 h-4" />
                                </div>
                             </div>
                           );
                        })}
                        {sequence.length > 5 && (
                           <div className="w-8 h-8 rounded-lg border-2 border-card bg-card p-0.5 shadow-sm">
                              <div className="w-full h-full rounded-md bg-secondary/30 text-muted-foreground/60 app-text-technical flex items-center justify-center border border-border/20">
                                +{sequence.length - 5}
                              </div>
                           </div>
                         )}
                      </div>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="app-text-metadata text-primary hover:text-primary/80 hover:bg-primary/5 transition-all group/btn h-9 rounded-lg px-4"
                        onClick={() => handleEditWorkflow(wf)}
                      >
                        {(isSuperadmin || !wf.is_template) ? 'Edit' : 'View'} Workflow <ArrowRight className="w-3.5 h-3.5 ml-2 group-hover/btn:translate-x-1 transition-transform" />
                      </Button>
                   </div>
                    <div className="absolute top-4 right-4 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all duration-300">
                      {(isSuperadmin || !wf.is_template) ? (
                        <>
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg bg-card/80 backdrop-blur-md border border-border/40 shadow-sm" onClick={() => handleEditWorkflow(wf)}>
                             <Edit className="w-3.5 h-3.5 text-muted-foreground" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg bg-card/80 backdrop-blur-md border border-red-500/20 shadow-sm text-red-500/60 hover:text-red-500" onClick={() => handleDeleteWorkflow(wf.id)}>
                             <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </>
                      ) : (
                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg bg-card/80 backdrop-blur-md border border-emerald-500/20 shadow-sm text-emerald-500/60 hover:text-emerald-500" title="Fork Workflow" onClick={() => handleEditWorkflow(wf)}>
                           <Copy className="w-3.5 h-3.5" />
                        </Button>
                      )}
                   </div>
               </div>
             );
          })
         }
      </div>
    </div>
  );
}

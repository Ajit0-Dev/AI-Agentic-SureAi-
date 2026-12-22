import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Separator } from './ui/separator';
import { ScrollArea } from './ui/scroll-area';
import {
  Plus,
  Trash2,
  Edit,
  Copy,
  MoreVertical,
  Save,
  X,
  RotateCcw,
  CheckCircle,
  Clock,
  Bot,
  Settings,
  Shield,
  Zap,
  Search,
  MessageSquare,
  FileCode,
  Terminal,
  Cpu,
  Layers,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { API_BASE_URL } from '../config/environment';
import { useAuth } from '../context/AuthContext';

// --- Category & Styling Constants ---

const AGENT_CATEGORIES = {
  TECHNICAL: {
    label: 'Technical',
    color: 'emerald',
    icon: Terminal,
    glow: 'shadow-emerald-500/20'
  },
  STRATEGY: {
    label: 'Strategy',
    color: 'blue',
    icon: Layers,
    glow: 'shadow-blue-500/20'
  },
  MANAGEMENT: {
    label: 'Management',
    color: 'amber',
    icon: Shield,
    glow: 'shadow-amber-500/20'
  },
  RESEARCH: {
    label: 'Research',
    color: 'purple',
    icon: Search,
    glow: 'shadow-purple-500/20'
  },
  CREATIVE: {
    label: 'Creative',
    color: 'pink',
    icon: Sparkles,
    glow: 'shadow-pink-500/20'
  }
};

const AGENT_MAPPING = {
  // Technical
  devops: 'TECHNICAL',
  io8devops: 'TECHNICAL',
  developer: 'TECHNICAL',
  io8developer: 'TECHNICAL',
  io8_mcp_project: 'TECHNICAL',
  directory_structure: 'TECHNICAL',
  io8directory_structure: 'TECHNICAL',
  flf_save: 'TECHNICAL',
  io8subagent: 'TECHNICAL',
  // Strategy/Analyst
  analyst: 'STRATEGY',
  io8analyst: 'STRATEGY',
  architect: 'STRATEGY',
  io8architect: 'STRATEGY',
  requirement_builder: 'STRATEGY',
  // Management
  pm: 'MANAGEMENT',
  io8pm: 'MANAGEMENT',
  sm: 'MANAGEMENT',
  io8sm: 'MANAGEMENT',
  po: 'MANAGEMENT',
  io8codermaster: 'MANAGEMENT',
  // Research
  web_search: 'RESEARCH',
  deep_research: 'RESEARCH',
  documentation_agent: 'RESEARCH',
  tester: 'RESEARCH',
  io8tester: 'RESEARCH',
  // Creative
  ui_ux: 'CREATIVE'
};

const getAgentCategory = (name) => {
  const categoryKey = AGENT_MAPPING[name] || 'STRATEGY';
  return AGENT_CATEGORIES[categoryKey];
};

// Agent Card Component
function AgentCard({ agent, agentName, onEdit, onCopy, onDelete, onReset, isSuperadmin }) {
  const [showMenu, setShowMenu] = useState(false);
  const isTemplate = agent.is_template;
  const canEdit = isSuperadmin || !isTemplate;
  const category = getAgentCategory(agentName);
  const Icon = category.icon;

  // Determine capabilities for icons
  const hasFiles = ['directory_structure', 'developer', 'analyst', 'architect', 'io8_mcp_project'].some(k => agentName.includes(k));
  const hasCLI = ['devops', 'developer', 'tester', 'io8subagent'].some(k => agentName.includes(k));
  const hasSearch = ['web_search', 'deep_research', 'requirement_builder'].some(k => agentName.includes(k));

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      whileHover={{ y: -8 }}
      className="relative group h-full transition-all duration-700"
    >
      <div className={`absolute -inset-1 bg-gradient-to-r from-${category.color}-500/10 to-transparent rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition duration-700`}></div>
      <Card className={`relative h-full overflow-hidden bg-card border border-border/60 hover:border-${category.color}-500/30 transition-all duration-300 rounded-2xl shadow-sm hover:shadow-md group/card active:scale-[0.99]`}>
        <CardHeader className="pb-5 px-8 pt-8">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-4 mb-4">
                <div className={`p-3 rounded-2xl bg-${category.color}-500/10 text-${category.color}-500 border border-${category.color}-500/20 shadow-sm transition-all duration-700 group-hover/card:rotate-12`}>
                  <Icon className="w-6 h-6" />
                </div>
                 <Badge variant="outline" className={`app-text-technical text-${category.color}-500 border-${category.color}-500/20 bg-${category.color}-500/5 py-1 px-3 rounded-md`}>
                   {category.label}
                 </Badge>
              </div>
              <div className="flex items-center gap-2 mb-2">
                <CardTitle className="app-text-label truncate leading-tight">
                  {agent.display_name || agentName}
                </CardTitle>
                {isTemplate && (
                    <Badge variant="outline" className="bg-amber-500/5 text-amber-500 border-amber-500/10 app-text-technical px-1.5 py-0">
                       <Shield className="w-2.5 h-2.5 mr-1" /> Template
                    </Badge>
                )}
              </div>
              <CardDescription className="app-text-description line-clamp-2 mt-2 min-h-[42px] leading-relaxed pr-4 opacity-90">
                {agent.description || 'Specialized AI assistant designed for specific autonomous tasks.'}
              </CardDescription>
            </div>
            
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                className="hover:bg-secondary/40 rounded-2xl w-10 h-10 active:scale-90 transition-all border border-transparent hover:border-border/30"
                onClick={() => setShowMenu(!showMenu)}
              >
                <MoreVertical className="w-5 h-5 text-muted-foreground/20" />
              </Button>
              <AnimatePresence>
                {showMenu && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95, y: -10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -10 }}
                    className="absolute right-0 top-14 z-50 w-48 bg-card p-1.5 shadow-lg border border-border/60 rounded-xl overflow-hidden"
                  >
                    {canEdit && (
                       <button
                         className="w-full px-3 py-2.5 text-left app-text-metadata hover:bg-secondary rounded-lg flex items-center gap-3 transition-all text-muted-foreground/70 hover:text-foreground group/item"
                         onClick={() => { onEdit(agent, agentName); setShowMenu(false); }}
                       >
                        <Edit className="w-4 h-4 text-blue-500/40 group-hover/item:text-blue-500 transition-colors" />
                        Edit Agent
                      </button>
                    )}
                     <button
                       className="w-full px-3 py-2.5 text-left app-text-metadata hover:bg-secondary rounded-lg flex items-center gap-3 transition-all text-muted-foreground/70 hover:text-foreground group/item"
                       onClick={() => { onCopy(agent, agentName); setShowMenu(false); }}
                     >
                      <Copy className="w-4 h-4 text-emerald-500/40 group-hover/item:text-emerald-500 transition-colors" />
                      {isTemplate ? 'Fork & Customize' : 'Duplicate'}
                    </button>
                    {isSuperadmin && !agent.is_custom && (
                       <button
                         className="w-full px-3 py-2.5 text-left app-text-metadata hover:bg-secondary rounded-lg flex items-center gap-3 transition-all text-muted-foreground/70 hover:text-foreground group/item"
                         onClick={() => { onReset(agentName); setShowMenu(false); }}
                       >
                        <RotateCcw className="w-4 h-4 text-amber-500/40 group-hover/item:text-amber-500 transition-colors" />
                        Reset to Default
                      </button>
                    )}
                    <div className="my-2 h-px bg-border/20 mx-2" />
                    {canEdit && (
                       <button
                         className="w-full px-3 py-2.5 text-left app-text-metadata hover:bg-red-500/5 text-red-500/60 hover:text-red-500 rounded-lg flex items-center gap-3 transition-all"
                         onClick={() => { onDelete(agent, agentName); setShowMenu(false); }}
                       >
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="pt-0 px-8 pb-8">
          <div className="flex items-center gap-4 mt-2 pb-5 border-b border-border/30">
            {hasFiles && (
              <div className="flex items-center gap-2" title="File System Access">
                 <FileCode className="w-4 h-4 text-primary/60" />
                 <span className="app-text-metadata">Files</span>
               </div>
            )}
            {hasCLI && (
              <div className="flex items-center gap-2" title="Terminal Execution">
                 <Terminal className="w-4 h-4 text-primary/60" />
                 <span className="app-text-metadata">CLI</span>
               </div>
            )}
            {hasSearch && (
              <div className="flex items-center gap-2" title="Web Search">
                 <Search className="w-4 h-4 text-primary/60" />
                 <span className="app-text-metadata">Web</span>
               </div>
            )}
              <div className="ml-auto flex gap-1">
                {agent.is_custom ? (
                  <Badge className="app-text-metadata bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-md px-2.5 py-0.5">Private</Badge>
                ) : (
                  <Badge variant="outline" className="app-text-metadata border-border/40 text-muted-foreground/60 rounded-md px-2.5 py-0.5">Core</Badge>
                )}
            </div>
          </div>
          
          <div className="mt-6 flex flex-col gap-3">
            <div className={`p-4 rounded-2xl bg-background-soft border border-border/40 shadow-inner`}>
              <div className="flex items-center gap-2 mb-2">
                <Bot className={`w-3.5 h-3.5 text-primary/50`} />
                <span className="app-text-metadata">Instruction Set</span>
              </div>
              <p className="app-text-description line-clamp-3 italic">
                "{(agent.current_prompt || agent.prompt || '').substring(0, 120)}..."
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// Agent Editor Component
function AgentEditor({ agent, agentName, isCustom, isSuperadmin, onSave, onCancel, onDelete }) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState(agent?.name || agentName || '');
  const [displayName, setDisplayName] = useState(agent?.display_name || '');
  const [description, setDescription] = useState(agent?.description || '');
  const [prompt, setPrompt] = useState(agent?.current_prompt || agent?.prompt || '');
  const [instructions, setInstructions] = useState(agent?.instructions || '');
  
  // Test Playground State
  const [testMessage, setTestMessage] = useState('');
  const [testChat, setTestChat] = useState([]);
  const [isTestLoading, setIsTestLoading] = useState(false);

  const handleSendMessage = async () => {
    if (!testMessage.trim()) return;
    
    const newMsg = { role: 'user', content: testMessage };
    setTestChat(prev => [...prev, newMsg]);
    setTestMessage('');
    setIsTestLoading(true);

    // Simulate Agent Response
    setTimeout(() => {
      const response = { 
        role: 'agent', 
        content: `Analyzing as ${displayName || 'Unknown Intelligence'}... 🔍\n\nI have processed your request: "${testMessage}". Based on my configuration, I would proceed with a clear execution strategy. How would you like me to refine my behavior?` 
      };
      setTestChat(prev => [...prev, response]);
      setIsTestLoading(false);
    }, 1200);
  };

  const PROMPT_TEMPLATES = {
    strict: "You are a highly analytical expert. Adhere strictly to the provided constraints. Do not innovate outside the boundaries. Respond concisely and professionally.",
    creative: "You are an innovative and creative thinker. Brainstorm outside the box and suggest modern, cutting-edge solutions. Prioritize user experience and high-end aesthetics.",
    friendly: "You are a helpful, patient assistant. Explain complex technical concepts in simple, easy-to-understand terms. Be encouraging and supportive in your tone."
  };

  useEffect(() => {
    if (agent) {
      setName(agent.name || agentName || '');
      setDisplayName(agent.display_name || '');
      setDescription(agent.description || '');
      setPrompt(agent.current_prompt || agent.prompt || '');
      setInstructions(agent.instructions || '');
    }
  }, [agent, agentName]);

  const handleSave = () => {
    if (!name.trim()) return alert('Agent ID is required');
    if (!displayName.trim()) return alert('Display name is required');
    if (!prompt.trim()) return alert('System prompt cannot be empty');

    onSave({
      id: agent?.id,
      name: name.trim().toLowerCase().replace(/\s+/g, '_'),
      display_name: displayName.trim(),
      description: description.trim(),
      prompt: prompt.trim(),
      instructions: instructions.trim(),
      is_custom: isCustom
    });
  };

  const steps = [
    { num: 1, title: 'Identity', icon: Bot },
    { num: 2, title: 'System Prompt', icon: Cpu },
    { num: 3, title: 'Constraints', icon: Shield },
    { num: 4, title: 'Playground', icon: MessageSquare }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.99 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-5xl mx-auto font-sans"
    >
      <div className="flex items-center justify-between mb-10">
        <div className="space-y-2">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 rounded-xl bg-primary/5 border border-primary/15 flex items-center justify-center">
              <Plus className="w-4 h-4 text-primary opacity-60" />
            </div>
            <span className="app-text-metadata">Agent Configuration</span>
          </div>
          <h2 className="app-heading-main">
            {agent ? 'Edit Agent' : 'Create Agent'}
          </h2>
          <p className="app-text-description">Configure this agent's identity, behavior, and structural constraints for autonomous execution.</p>
        </div>
        <div className="flex items-center gap-6 bg-secondary/30 p-3 rounded-2xl border border-border/40">
          {steps.map((s) => (
            <React.Fragment key={s.num}>
              <div className={`flex flex-col items-center gap-2 transition-all duration-300 ${step >= s.num ? 'text-primary' : 'text-muted-foreground/20'}`}>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all duration-300 ${
                  step === s.num ? 'border-primary bg-primary text-primary-foreground shadow-md' : 
                  step > s.num ? 'border-primary/30 bg-primary/5 text-primary' : 'border-border/40 bg-card'
                }`}>
                   <s.icon className="w-4 h-4" />
                 </div>
                 <span className="app-text-metadata">{s.title}</span>
               </div>
              {s.num < steps.length && (
                <div className={`w-8 h-px rounded-full transition-all duration-300 ${step > s.num ? 'bg-primary/30' : 'bg-border/30'}`} />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      <Card className="bg-card border border-border/60 overflow-hidden relative shadow-md rounded-2xl">
        <CardContent className="p-10 relative z-10 min-h-[520px]">
          <AnimatePresence mode="wait">
            
            {/* STEP 1: IDENTITY */}
            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-12">
                 <div className="space-y-1">
                   <h3 className="text-xl font-semibold text-foreground">Identity</h3>
                   <p className="app-text-label opacity-60">Set the name, display title, and description for this agent.</p>
                 </div>
                
                <div className="grid grid-cols-2 gap-10">
                   <div className="space-y-2">
                     <Label className="app-text-metadata opacity-60 block">Display Name</Label>
                    <Input 
                      value={displayName} 
                      onChange={e => setDisplayName(e.target.value)}
                      placeholder="e.g. Senior Architecture Lead"
                      className="bg-background-soft border-border/40 text-foreground h-12 rounded-xl px-4 font-medium shadow-sm placeholder:text-muted-foreground/30"
                    />
                  </div>
                   <div className="space-y-2">
                     <Label className="app-text-metadata opacity-60 block">Agent ID</Label>
                    <Input 
                      value={name} 
                      onChange={e => setName(e.target.value)}
                      disabled={!isCustom}
                       placeholder="e.g. sr_architect_01"
                      className="bg-background-soft border-border/40 text-foreground app-text-technical h-12 rounded-xl px-4 shadow-sm disabled:opacity-40"
                    />
                    <p className="app-text-technical opacity-40 flex items-center gap-1.5 mt-1">
                       <Info className="w-3 h-3" /> Used internally to identify this agent.
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="app-text-metadata opacity-60 block">Description</Label>
                  <Textarea 
                    value={description} 
                    onChange={e => setDescription(e.target.value)}
                    placeholder="A brief summary of what this agent does and its area of expertise."
                    className="bg-background-soft border-border/40 text-foreground resize-none rounded-xl p-4 font-normal leading-relaxed shadow-sm min-h-[120px] placeholder:text-muted-foreground/30"
                    rows={4}
                  />
                </div>
              </motion.div>
            )}

            {/* STEP 2: SYSTEM PROMPT */}
            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-10">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <h3 className="text-xl font-semibold text-foreground">System Prompt</h3>
                    <p className="app-text-metadata opacity-60">Write the main behavioral directive for this agent.</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="h-9 app-text-metadata px-4 rounded-lg border-border/50" onClick={() => setPrompt(prompt + '\n' + PROMPT_TEMPLATES.strict)}>
                      + Strict
                    </Button>
                    <Button variant="outline" size="sm" className="h-9 app-text-metadata px-4 rounded-lg border-border/50" onClick={() => setPrompt(prompt + '\n' + PROMPT_TEMPLATES.creative)}>
                      + Creative
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                   <Label className="app-text-metadata opacity-60 block">Prompt</Label>
                   <Textarea 
                    value={prompt} 
                    onChange={e => setPrompt(e.target.value)}
                    placeholder="Write the system prompt: 'You are a Senior Research Analyst. Your primary goal is...'"
                    className="bg-background-soft border-border/40 text-foreground app-text-technical leading-relaxed p-5 rounded-xl h-[380px] shadow-sm resize-none focus:ring-1 focus:ring-primary/20 outline-none transition-all"
                  />
                </div>
              </motion.div>
            )}

            {/* STEP 3: CONSTRAINTS */}
            {step === 3 && (
              <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-10">
                <div className="space-y-1">
                  <h3 className="text-xl font-semibold text-foreground">Constraints</h3>
                  <p className="app-text-metadata opacity-60">Rules and restrictions this agent must follow.</p>
                </div>

                <div className="bg-primary/5 border border-primary/10 rounded-xl p-4 flex gap-4 mb-4">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 border border-primary/15">
                    <Shield className="w-4 h-4 text-primary opacity-60" />
                  </div>
                  <p className="app-text-label opacity-60">
                    <span className="text-primary font-semibold block mb-1">About Constraints</span>
                    Constraints act as hard limits on agent behavior—useful for enforcing output formats, restricting access, or maintaining tone.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label className="app-text-metadata opacity-60 block">Instructions</Label>
                  <Textarea 
                    value={instructions} 
                    onChange={e => setInstructions(e.target.value)}
                    placeholder="1. Never modify system files without explicit permission.\n2. Always respond in structured JSON when requested."
                    className="bg-background-soft border-border/40 text-foreground app-text-technical leading-relaxed p-5 rounded-xl h-[300px] shadow-sm resize-none focus:ring-1 focus:ring-primary/20 outline-none transition-all"
                  />
                </div>
              </motion.div>
            )}

            {/* STEP 4: PLAYGROUND */}
            {step === 4 && (
              <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-10">
                <div className="space-y-1">
                  <h3 className="text-xl font-semibold text-foreground">Test Playground</h3>
                  <p className="app-text-metadata opacity-60">Send a test message to preview how this agent responds.</p>
                </div>

                <div className="bg-background-soft border border-border/40 rounded-xl h-[420px] flex flex-col shadow-sm overflow-hidden">
                  <ScrollArea className="flex-1 p-6">
                    {testChat.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center opacity-20 mt-20">
                        <div className="w-14 h-14 rounded-2xl bg-secondary/50 flex items-center justify-center mb-4">
                          <MessageSquare className="w-7 h-7" />
                        </div>
                        <p className="app-text-metadata">Send a message to test this agent</p>
                      </div>
                    ) : (
                      <div className="space-y-8">
                        {testChat.map((m, i) => (
                          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[85%] p-4 rounded-xl app-text-label leading-relaxed shadow-sm ${
                              m.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-card text-foreground border border-border/60'
                            }`}>
                              {m.content}
                            </div>
                          </div>
                        ))}
                        {isTestLoading && (
                          <div className="flex justify-start">
                            <div className="bg-card px-6 py-4 rounded-[24px] rounded-tl-none border border-border/60 shadow-sm">
                              <div className="flex gap-2 px-1">
                                <div className="w-2 h-2 bg-primary/40 rounded-full animate-bounce" />
                                <div className="w-2 h-2 bg-primary/40 rounded-full animate-bounce [animation-delay:0.2s]" />
                                <div className="w-2 h-2 bg-primary/40 rounded-full animate-bounce [animation-delay:0.4s]" />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </ScrollArea>
                  <div className="p-4 border-t border-border/30 flex gap-3 bg-card/50">
                    <Input 
                      placeholder="Type a test message..." 
                      className="bg-background border-border/40 app-text-technical h-11 rounded-xl px-4 shadow-sm focus-visible:ring-primary/10"
                      value={testMessage}
                      onChange={e => setTestMessage(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
                    />
                    <Button size="icon" className="h-11 w-11 rounded-xl bg-primary text-primary-foreground shadow-sm active:scale-95 transition-all" onClick={handleSendMessage}>
                      <Zap className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                <div className="flex items-center gap-2 app-text-metadata opacity-40 pl-1 mt-2">
                  <Bot className="w-3.5 h-3.5" />
                  <span>Uses current prompt and constraints for simulation.</span>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </CardContent>
        
        {/* Actions Footer */}
        <div className="p-5 bg-background-soft/80 border-t border-border/40 flex items-center justify-between">
          <div className="flex gap-3">
            <Button variant="ghost" className="text-muted-foreground/50 hover:text-foreground app-text-metadata h-10 px-5 rounded-xl" onClick={onCancel}>
              Cancel
            </Button>
            {agent && isCustom && (
              <Button variant="ghost" className="text-red-500/50 hover:text-red-600 hover:bg-red-500/5 app-text-metadata h-10 px-5 rounded-xl" onClick={() => onDelete(agent, agentName)}>
                <Trash2 className="w-4 h-4 mr-2" /> Delete
              </Button>
            )}
          </div>
          
          <div className="flex gap-3">
            {step > 1 && (
              <Button variant="outline" className="border-border/50 bg-card text-muted-foreground/70 app-text-metadata h-10 px-5 rounded-xl hover:text-foreground" onClick={() => setStep(step - 1)}>
                <ChevronLeft className="w-4 h-4 mr-1" /> Back
              </Button>
            )}
            
            {step < 4 ? (
              <Button className="bg-primary text-primary-foreground app-text-metadata h-10 px-6 rounded-xl shadow-sm active:scale-95 transition-all" onClick={() => setStep(step + 1)}>
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            ) : (
              <Button className={`${(!isSuperadmin && agent?.is_template) ? 'bg-amber-600 hover:bg-amber-500' : 'bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20'} app-text-metadata h-10 px-8 rounded-xl shadow-sm active:scale-95 transition-all outline-none font-bold`} onClick={handleSave}>
                {(!isSuperadmin && agent?.is_template) ? (
                  <><Copy className="w-4 h-4 mr-2" /> Fork & Customize</>
                ) : (
                  <><Save className="w-4 h-4 mr-2" /> Save Agent</>
                )}
              </Button>
            )}
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

export default function AgentManager({ onSubViewChange }) {
  const { user, getAuthHeader } = useAuth();
  const [agents, setAgents] = useState({});
  const [loading, setLoading] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [editingAgent, setEditingAgent] = useState(null);
  const [editingAgentName, setEditingAgentName] = useState(null);
  const [isCustomAgent, setIsCustomAgent] = useState(false);
  
  const isSuperadmin = user?.role === 'SUPERADMIN';
  const [notification, setNotification] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('ALL');

  // Sync with parent navigation
  useEffect(() => {
    if (showEditor) {
      onSubViewChange?.({
        name: 'Agent Editor',
        onBack: () => {
          setShowEditor(false);
          setEditingAgent(null);
          setEditingAgentName(null);
        }
      });
    } else {
      onSubViewChange?.(null);
    }
  }, [showEditor, onSubViewChange]);

  // Fetch agents on component mount
  useEffect(() => {
    fetchAgents();
  }, []);

  const fetchAgents = async () => {
    try {
      setLoading(true);
      const authHeaders = getAuthHeader();
      
      // Fetch both built-in prompts and database custom agents
      const [promptsRes, customRes] = await Promise.all([
        fetch(`${API_BASE_URL}/agents/prompts`, { headers: { ...authHeaders } }),
        fetch(`${API_BASE_URL}/agents/custom`, { headers: { ...authHeaders } })
      ]);

      let mergedAgents = {};

      if (promptsRes.ok) {
        const promptsData = await promptsRes.json();
        // Mark built-in agents explicitly
        Object.entries(promptsData.agents || {}).forEach(([name, agent]) => {
          mergedAgents[name] = { ...agent, is_custom: false };
        });
      }

      if (customRes.ok) {
        const customData = await customRes.json();
        const customList = customData.custom_agents || [];
        customList.forEach(agent => {
          mergedAgents[agent.name] = { ...agent, is_custom: true };
        });
      }

      setAgents(mergedAgents);
      return mergedAgents;
    } catch (error) {
      console.error('Error fetching agents:', error);
      return {};
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const handleCreateCustomAgent = () => {
    setEditingAgent(null);
    setEditingAgentName(null);
    setIsCustomAgent(true);
    setShowEditor(true);
  };

  const handleEditAgent = (agent, agentName) => {
    const currentAgent = agents[agentName] || agent;
    setEditingAgent(currentAgent);
    setEditingAgentName(agentName);
    setIsCustomAgent(currentAgent.is_custom || false);
    setShowEditor(true);
  };

  const handleCopyAgent = async (agent, agentName) => {
    if (agent.is_custom) {
      const newName = prompt('Enter name for the copied agent:', `${agent.name}_copy`);
      if (!newName) return;
      try {
        const response = await fetch(`${API_BASE_URL}/agents/custom/${agent.id}/copy`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            ...getAuthHeader()
          },
          body: JSON.stringify({ name: newName }),
        });
        if (response.ok) {
          showNotification('Custom agent copied successfully', 'success');
          fetchAgents();
        } else {
          const error = await response.json();
          showNotification(`Error: ${error.error}`, 'error');
        }
      } catch (error) { showNotification('Network error occurred', 'error'); }
    } else {
      const newName = prompt('Enter name for the copied agent:', `${agentName}_custom`);
      if (!newName) return;
      try {
        const response = await fetch(`${API_BASE_URL}/agents/custom`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            ...getAuthHeader()
          },
          body: JSON.stringify({
            name: newName,
            display_name: `Copy of ${agent.display_name || agentName}`,
            description: agent.description || '',
            prompt: agent.current_prompt || agent.prompt || '',
            instructions: agent.instructions || ''
          }),
        });
        if (response.ok) {
          showNotification('Agent copied as custom agent successfully', 'success');
          fetchAgents();
        } else {
          const error = await response.json();
          showNotification(`Error: ${error.error}`, 'error');
        }
      } catch (error) { showNotification('Network error occurred', 'error'); }
    }
  };

  const handleDeleteAgent = async (agent, agentName) => {
    const agentDisplayName = agent.display_name || agentName;
    if (!confirm(`Are you sure you want to delete "${agentDisplayName}"?`)) return;
    if (agent.is_custom) {
      try {
        const response = await fetch(`${API_BASE_URL}/agents/custom/${agent.id}`, { 
          method: 'DELETE',
          headers: { ...getAuthHeader() }
        });
        if (response.ok) {
          showNotification('Custom agent deleted successfully', 'success');
          fetchAgents();
        } else {
          const error = await response.json();
          showNotification(`Error: ${error.error}`, 'error');
        }
      } catch (error) { showNotification('Network error occurred', 'error'); }
    } else {
      try {
        const response = await fetch(`${API_BASE_URL}/agents/prompts/${agentName}/reset`, { 
          method: 'POST',
          headers: { ...getAuthHeader() }
        });
        if (response.ok) {
          showNotification('Built-in agent reset to default', 'success');
          fetchAgents();
        } else {
          const error = await response.json();
          showNotification(`Error: ${error.error}`, 'error');
        }
      } catch (error) { showNotification('Network error occurred', 'error'); }
    }
  };

  const handleResetAgent = async (agentName) => {
    if (!confirm(`Are you sure you want to reset "${agentName}" to default?`)) return;
    try {
      const response = await fetch(`${API_BASE_URL}/agents/prompts/${agentName}/reset`, { 
        method: 'POST',
        headers: { ...getAuthHeader() }
      });
      if (response.ok) {
        showNotification('Agent reset to default successfully', 'success');
        fetchAgents();
      } else {
        const error = await response.json();
        showNotification(`Error: ${error.error}`, 'error');
      }
    } catch (error) { showNotification('Network error occurred', 'error'); }
  };

  const handleSaveAgent = async (agentData) => {
    try {
      if (agentData.is_custom) {
        const isForking = user?.role !== 'SUPERADMIN' && editingAgent?.is_template;
        const url = (agentData.id && !isForking) ? `${API_BASE_URL}/agents/custom/${agentData.id}` : `${API_BASE_URL}/agents/custom`;
        const method = (agentData.id && !isForking) ? 'PUT' : 'POST';
        
        const savePayload = {
          ...agentData,
          name: isForking ? `${agentData.name}_copy` : agentData.name,
          display_name: isForking ? `${agentData.display_name} (Copy)` : agentData.display_name,
          is_template: false // User copies are never templates
        };

        const response = await fetch(url, {
          method,
          headers: { 
            'Content-Type': 'application/json',
            ...getAuthHeader()
          },
          body: JSON.stringify(savePayload),
        });
        if (response.ok) {
          showNotification(agentData.id ? 'Custom agent updated successfully' : 'Custom agent created successfully', 'success');
          setShowEditor(false);
          setEditingAgent(null);
          setEditingAgentName(null);
          await forceRefreshAgents();
        } else {
          const error = await response.json();
          showNotification(`Error: ${error.error}`, 'error');
        }
      } else {
        const updatePromises = [
          fetch(`${API_BASE_URL}/agents/prompts/${agentData.name}`, {
            method: 'PUT',
            headers: { 
              'Content-Type': 'application/json',
              ...getAuthHeader()
            },
            body: JSON.stringify({ prompt: agentData.prompt }),
          }),
          fetch(`${API_BASE_URL}/agents/instructions/${agentData.name}`, {
            method: 'PUT',
            headers: { 
              'Content-Type': 'application/json',
              ...getAuthHeader()
            },
            body: JSON.stringify({ instructions: agentData.instructions }),
          })
        ];
        const responses = await Promise.all(updatePromises);
        if (responses.every(r => r.ok)) {
          showNotification('Built-in agent updated successfully', 'success');
          setShowEditor(false);
          setEditingAgent(null);
          setEditingAgentName(null);
          await forceRefreshAgents();
        } else {
          showNotification('Error updating built-in agent', 'error');
        }
      }
    } catch (error) { showNotification('Network error occurred', 'error'); }
  };

  const forceRefreshAgents = async () => {
    let retryCount = 0;
    while (retryCount < 3) {
      try {
        await new Promise(r => setTimeout(r, 500));
        const response = await fetch(`${API_BASE_URL}/agents/prompts`, {
          headers: { ...getAuthHeader() }
        });
        if (response.ok) {
          const data = await response.json();
          setAgents(data.agents || {});
          break;
        }
        retryCount++;
      } catch (e) { retryCount++; }
    }
  };

  const builtInAgentsList = Object.entries(agents).filter(([_, agent]) => !agent.is_custom);
  const customAgentsList = Object.entries(agents).filter(([_, agent]) => agent.is_custom);

  const normalizedQuery = (searchQuery || '').trim().toLowerCase();
  const matchesSearch = (name, agent) => {
    if (!normalizedQuery) return true;
    return (
      (name || '').toLowerCase().includes(normalizedQuery) ||
      (agent.display_name || '').toLowerCase().includes(normalizedQuery) ||
      (agent.description || '').toLowerCase().includes(normalizedQuery)
    );
  };

  const filteredBuiltIn = builtInAgentsList.filter(([name, agent]) => matchesSearch(name, agent));
  const filteredCustom = customAgentsList.filter(([name, agent]) => matchesSearch(name, agent));

  const allAgentsList = [...filteredBuiltIn, ...filteredCustom];
  const displayedAgents = allAgentsList.filter(([name]) => {
    if (activeTab === 'ALL') return true;
    if (activeTab === 'CUSTOM') return agents[name]?.is_custom;
    return AGENT_MAPPING[name] === activeTab;
  });

  if (showEditor) {
    return (
      <AgentEditor
        agent={editingAgent}
        agentName={editingAgentName}
        isCustom={isCustomAgent}
        isSuperadmin={isSuperadmin}
        onSave={handleSaveAgent}
        onCancel={() => { setShowEditor(false); setEditingAgent(null); }}
        onDelete={handleDeleteAgent}
      />
    );
  }

  return (
    <div className="space-y-16 pb-32 font-sans animate-in fade-in duration-700">
      {notification && (
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="fixed top-24 right-8 z-[100] w-96">
          <Alert className="bg-primary border-none text-primary-foreground rounded-xl shadow-lg p-4 flex items-center gap-3">
            <CheckCircle className="w-5 h-5" />
            <AlertDescription className="app-text-metadata leading-relaxed">{notification.message}</AlertDescription>
          </Alert>
        </motion.div>
      )}

      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 py-8 border-b border-border/20">
        <div className="space-y-2">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-xl bg-primary/5 border border-primary/10 flex items-center justify-center">
              <Bot className="w-5 h-5 text-primary/60" />
            </div>
            <span className="app-text-metadata">Module</span>
          </div>
          <h2 className="text-4xl font-black text-foreground tracking-tight">Agent Studio</h2>
          <p className="app-subtext-prominent max-w-xl">
            Manage and configure your autonomous AI agents. Refine their logic, capabilities, and system instructions.
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 bg-secondary/20 p-2.5 rounded-2xl border border-border/40">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/30" />
            <Input
              placeholder="Search agents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-64 bg-card border-border/40 transition-all rounded-xl h-10 app-text-metadata shadow-sm"
            />
          </div>
          <Button 
            onClick={handleCreateCustomAgent} 
            className="bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 app-text-metadata px-5 h-10 rounded-xl shadow-sm active:scale-95 transition-all font-bold"
          >
            <Plus className="w-4 h-4 mr-2" /> New Agent
          </Button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex overflow-x-auto gap-2 pb-4 custom-scrollbar">
        <button 
          onClick={() => setActiveTab('ALL')} 
          className={`px-5 py-2 rounded-xl app-text-metadata transition-all duration-200 border whitespace-nowrap ${
            activeTab === 'ALL' 
              ? 'bg-primary/10 text-primary border-primary/20 shadow-sm font-bold' 
              : 'bg-background-soft text-muted-foreground/60 hover:bg-secondary hover:text-foreground border-border/40'
          }`}
        >
          All Agents
        </button>
        {Object.entries(AGENT_CATEGORIES).map(([key, cat]) => (
          <button 
            key={key} 
            onClick={() => setActiveTab(key)} 
            className={`px-4 py-2 rounded-xl app-text-metadata flex items-center gap-2 transition-all duration-200 border whitespace-nowrap ${
              activeTab === key 
                ? `bg-${cat.color}-500/10 text-${cat.color}-600 border-${cat.color}-500/30 shadow-sm` 
                : 'bg-background-soft text-muted-foreground/60 hover:bg-secondary hover:text-foreground border-border/40'
            }`}
          >
            <cat.icon className={`w-3.5 h-3.5 ${activeTab === key ? `text-${cat.color}-500` : 'opacity-30'}`} /> {cat.label}
          </button>
        ))}
        <button 
          onClick={() => setActiveTab('CUSTOM')} 
          className={`px-4 py-2 rounded-xl app-text-metadata transition-all duration-200 border whitespace-nowrap ${
            activeTab === 'CUSTOM' 
              ? 'bg-amber-500/10 text-amber-600 border-amber-500/30 shadow-sm' 
              : 'bg-background-soft text-muted-foreground/60 hover:bg-secondary hover:text-foreground border-border/40'
          }`}
        >
          Custom
        </button>
      </div>

      {/* Agent Grid */}
      <div className="min-h-[600px] relative">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-40">
            <div className="relative w-14 h-14 mb-6">
              <div className="absolute inset-0 border-2 border-primary/10 rounded-full" />
              <div className="absolute inset-0 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-1">Loading agents</h3>
            <p className="app-text-metadata opacity-40">Fetching assistant configurations...</p>
          </div>
        ) : displayedAgents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 bg-background-soft/40 border border-border/20 border-dashed rounded-2xl animate-in fade-in duration-500">
            <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mb-6">
              <Bot className="w-8 h-8 text-muted-foreground/20" />
            </div>
            <h3 className="text-xl font-semibold text-foreground/30 mb-2">No agents found</h3>
            <p className="text-muted-foreground/40 text-sm max-w-xs text-center leading-relaxed">No agents match your current filter. Create a new agent to get started.</p>
          </div>
        ) : (
          <motion.div 
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10" 
            initial="hidden" 
            animate="visible" 
            variants={{ visible: { transition: { staggerChildren: 0.05 } } }}
          >
            <AnimatePresence mode="popLayout">
              {displayedAgents.map(([agentName, agent]) => (
                <AgentCard 
                  key={agentName} 
                  agent={agent} 
                  agentName={agentName} 
                  onEdit={handleEditAgent} 
                  onCopy={handleCopyAgent} 
                  onDelete={handleDeleteAgent} 
                  onReset={handleResetAgent} 
                  isSuperadmin={isSuperadmin}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </div>
  );
}

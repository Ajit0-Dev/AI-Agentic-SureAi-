import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { 
  Plus, 
  RefreshCw, 
  Save, 
  X, 
  GripVertical, 
  CheckCircle2, 
  Star, 
  Cpu, 
  Zap, 
  Globe, 
  ShieldAlert, 
  Search,
  LayoutGrid,
  Activity,
  ArrowRight,
  Eye,
  EyeOff,
  Terminal,
  Command,
  Settings2,
  Trash2
} from 'lucide-react';
import providerService from './providerService';
import { Badge } from '../ui/badge';
import { API_BASE_URL } from '../../config/environment';
import { useAuth } from '../../context/AuthContext';

// dnd-kit imports
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// --- Improved Provider Icons Strategy ---
const ProviderIcon = ({ name, className = "w-5 h-5" }) => {
  const n = name?.toLowerCase() || '';
  if (n.includes('openai')) return <div className={`p-2 rounded-xl bg-emerald-500/5 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/10 dark:border-emerald-500/20 shadow-sm`}><Zap className={className} /></div>;
  if (n.includes('gemini') || n.includes('google')) return <div className={`p-2 rounded-xl bg-blue-500/5 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/10 dark:border-blue-500/20 shadow-sm`}><Globe className={className} /></div>;
  if (n.includes('anthropic') || n.includes('claude')) return <div className={`p-2 rounded-xl bg-orange-500/5 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/10 dark:border-orange-500/20 shadow-sm`}><Cpu className={className} /></div>;
  if (n.includes('groq')) return <div className={`p-2 rounded-xl bg-amber-500/5 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/10 dark:border-amber-500/20 shadow-sm`}><Zap className={className} /></div>;
  if (n.includes('local') || n.includes('ollama')) return <div className={`p-2 rounded-xl bg-slate-500/5 dark:bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/10 dark:border-slate-500/20 shadow-sm`}><Terminal className={className} /></div>;
  return <div className={`p-2 rounded-xl bg-muted/30 dark:bg-secondary/40 text-muted-foreground/40 dark:text-muted-foreground/60 border border-border/20 dark:border-border/40 shadow-sm`}><Command className={className} /></div>;
};

// --- Sortable Item Component ---
const SortableProviderItem = ({ provider, index, onEdit, onDelete, onToggle, onSetDefault }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: provider.id || provider.provider_name });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
    opacity: isDragging ? 0.8 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="mb-6 group">
      <Card className={`bg-card/50 backdrop-blur-sm border border-border/60 dark:border-border hover:border-primary/20 dark:hover:border-primary/40 transition-all duration-500 rounded-[32px] overflow-hidden hover:shadow-2xl hover:-translate-y-1 shadow-sm ${isDragging ? "shadow-2xl border-primary/50 bg-secondary/20 ring-1 ring-primary/10" : ""}`}>
        <CardHeader className="pb-4 px-8 pt-8">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-6">
              <button
                {...attributes}
                {...listeners}
                className="mt-1 flex items-center justify-center w-10 h-10 rounded-2xl text-muted-foreground/10 dark:text-muted-foreground/20 hover:text-muted-foreground/40 dark:hover:text-muted-foreground/60 hover:bg-muted/30 dark:hover:bg-secondary transition-all outline-none cursor-grab active:cursor-grabbing border border-transparent hover:border-border/40"
                title="Reorder Intelligence Priority"
              >
                <GripVertical className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-6">
                <ProviderIcon name={provider.provider_name} />
                <div className="min-w-0">
                  <CardTitle className="text-xl font-semibold text-foreground flex items-center gap-3 leading-tight truncate uppercase tracking-tight">
                    {provider.provider_name}
                    {provider.is_default && <Star className="w-4 h-4 text-amber-500 fill-amber-500" />}
                  </CardTitle>
                  <CardDescription className="app-text-metadata opacity-40 mt-1.5">
                    {provider.model_name}
                  </CardDescription>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 bg-background-soft/80 dark:bg-black/40 p-2 rounded-2xl border border-border/40 dark:border-border shadow-inner">
                <div className="flex items-center gap-2.5 px-3">
                   <div className={`w-2.5 h-2.5 rounded-full ${provider.enabled ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.4)]' : 'bg-muted-foreground/10 dark:bg-muted-foreground/20'}`} />
                   <span className={`app-text-technical ${provider.enabled ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground/30 dark:text-muted-foreground/60'}`}>
                     {provider.enabled ? "Online" : "Disabled"}
                   </span>
                </div>
                <div className="w-[1px] h-5 bg-border/20 dark:bg-border/40" />
                <button 
                  onClick={() => onToggle(provider, !provider.enabled)}
                  className={`w-8 h-4 rounded-full transition-all relative ${provider.enabled ? 'bg-emerald-500/20' : 'bg-background-soft dark:bg-card border border-border/20 dark:border-border'}`}
                >
                  <div className={`absolute top-0.5 w-3 h-3 rounded-full transition-all ${provider.enabled ? 'right-0.5 bg-emerald-500' : 'left-0.5 bg-muted-foreground/20 dark:bg-muted-foreground/40'}`} />
                </button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="px-8 pb-8">
          <div className="flex items-center gap-4 ml-16">
             <div className="flex-1 bg-background-soft/60 dark:bg-secondary/20 border border-border/20 dark:border-border/40 p-2.5 rounded-xl flex items-center gap-3 overflow-hidden shadow-inner">
                <Globe className="w-3.5 h-3.5 text-muted-foreground/20 dark:text-muted-foreground/40 flex-shrink-0" />
                <span className="app-text-technical opacity-40 select-all">
                   {provider.base_url || 'https://api.intelligence-core.net/v1'}
                </span>
             </div>
             
             <div className="flex items-center gap-2">
                <Badge variant="outline" className="app-text-technical border-emerald-500/20 dark:border-emerald-500/40 bg-emerald-500/5 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg py-1 px-3">
                   Vision
                </Badge>
                <Badge variant="outline" className="app-text-technical border-blue-500/20 dark:border-blue-500/40 bg-blue-500/5 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg py-1 px-3">
                   Tools
                </Badge>
             </div>
          </div>

          <div className="flex items-center justify-between mt-8 ml-16 border-t border-border/30 dark:border-border/10 pt-6 opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0 duration-500">
             <div className="flex items-center gap-2.5 app-text-technical opacity-30">
                <Activity className="w-3.5 h-3.5 text-emerald-500/40 dark:text-emerald-500/60" />
                Validated: <span className="text-muted-foreground/60 dark:text-muted-foreground/80">120ms latency</span>
             </div>

            <div className="flex gap-2">
              {!provider.is_default && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onSetDefault(provider)}
                  className="h-10 px-4 rounded-xl text-amber-600/40 dark:text-amber-600/60 hover:text-amber-600 hover:bg-amber-500/5 app-text-metadata transition-all"
                >
                  <Star className="w-3.5 h-3.5 mr-2" /> Make Primary
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEdit(provider)}
                className="h-10 px-4 rounded-xl text-muted-foreground/40 dark:text-muted-foreground/60 hover:text-foreground hover:bg-muted/30 dark:hover:bg-secondary app-text-metadata transition-all"
              >
                <Settings2 className="w-3.5 h-3.5 mr-2" /> Configure
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDelete(provider)}
                className="h-10 px-4 rounded-xl text-red-600/30 dark:text-red-600/50 hover:text-red-600 hover:bg-red-500/5 app-text-metadata transition-all"
              >
                <Trash2 className="w-3.5 h-3.5 mr-2" /> Remove
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

const ProviderManager = ({ showNotification }) => {
  const { user, getAuthHeader } = useAuth();
  const isSuperadmin = user?.role === 'SUPERADMIN';
  const [loading, setLoading] = useState(true);
  const [providers, setProviders] = useState([]);
  const [error, setError] = useState(null);
  const [showTokens, setShowTokens] = useState(false);

  // -- Form State --
  const [showProviderDialog, setShowProviderDialog] = useState(false);
  const [editingProvider, setEditingProvider] = useState(null);
  const [testResult, setTestResult] = useState(null);
  const [isTesting, setIsTesting] = useState(false);
  const [providerForm, setProviderForm] = useState({
    provider_name: '',
    model_name: '',
    api_key: '',
    base_url: '',
    priority: 10,
    enabled: true,
    is_default: false
  });

  // -- Reorder State --
  const [hasOrderChanged, setHasOrderChanged] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  const contextSensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const resetForm = () => {
    setEditingProvider(null);
    setShowProviderDialog(false);
    setTestResult(null);
    setProviderForm({
      provider_name: '',
      model_name: '',
      api_key: '',
      base_url: '',
      priority: 10,
      enabled: true,
      is_default: false
    });
  };

  const handleCreateProvider = async () => {
    try {
      await providerService.createProvider(providerForm);
      if (showNotification) showNotification('Intelligence unit provisioned', 'success');
      resetForm();
      fetchProviders();
    } catch (error) {
      if (showNotification) showNotification('Provisioning failed', 'error');
    }
  };

  const handleUpdateProvider = async (providerId) => {
    try {
      await providerService.updateProvider(providerId, providerForm);
      if (showNotification) showNotification('Configuration updated', 'success');
      resetForm();
      fetchProviders();
    } catch (error) {
      if (showNotification) showNotification('Update rejected', 'error');
    }
  };

  const handleEditProvider = (provider) => {
    setEditingProvider(provider);
    setProviderForm({
      provider_name: provider.provider_name || '',
      model_name: provider.model_name || '',
      api_key: provider.api_key || '',
      base_url: provider.base_url || '',
      priority: provider.priority || 10,
      enabled: provider.enabled !== false,
      is_default: provider.is_default || false
    });
    setTestResult(null);
    setShowProviderDialog(true);
  };

  const handleToggle = async (provider, checked) => {
    setProviders(prev => prev.map(p => (p.id || p.provider_name) === (provider.id || provider.provider_name) ? { ...p, enabled: checked } : p));
    try {
      await providerService.updateProvider(provider.id || provider.provider_name, { enabled: checked });
    } catch {
      fetchProviders();
    }
  };

  const handleSetDefault = async (provider) => {
    try {
      await providerService.setDefaultProvider(provider.id);
      if (showNotification) showNotification(`${provider.provider_name} established as primary brain`, 'success');
      fetchProviders();
    } catch {
      if (showNotification) showNotification('Primary switch failed', 'error');
    }
  };

  const handleDelete = (provider) => {
    if (window.confirm('Terminate this intelligence bridge?')) {
      providerService.deleteProvider(provider.id || provider.provider_name);
      fetchProviders();
    }
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      setProviders((items) => {
        const oldIndex = items.findIndex((item) => (item.id || item.provider_name) === active.id);
        const newIndex = items.findIndex((item) => (item.id || item.provider_name) === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
      setHasOrderChanged(true);
    }
  };

  const handleSaveOrder = async () => {
    setSavingOrder(true);
    try {
      const ids = providers.map(p => p.id);
      await providerService.reorderProviders(ids);
      if (showNotification) showNotification('Priority sequence updated', 'success');
      setHasOrderChanged(false);
    } catch {
      if (showNotification) showNotification('Reorder failed', 'error');
      fetchProviders();
    } finally {
      setSavingOrder(false);
    }
  };

  useEffect(() => {
    fetchProviders();
  }, []);

  const fetchProviders = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await providerService.getProviders();
      let list = Array.isArray(data) ? data : (data.configs || data.providers || [data]);
      list = list.filter(item => item !== null && typeof item === 'object');
      setProviders(list);
      setHasOrderChanged(false);
    } catch (err) {
      setError(err.message || 'Brain synchronization failed');
    } finally {
      setLoading(false);
    }
  };

  if (!isSuperadmin) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <ShieldAlert className="w-12 h-12 text-red-500/40 mb-4" />
        <h3 className="text-xl font-bold text-foreground mb-2">Unauthorized Access</h3>
        <p className="text-white/40 app-text-label max-w-xs">You do not have the required administrative privileges to manage AI Provider infrastructure.</p>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto space-y-8 pb-12 animate-in fade-in duration-500">
      {/* Infrastructure Header — Industrial Scale */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 py-8 border-b border-border/30 dark:border-border/10">
        <div className="space-y-4">
          <h2 className="text-4xl font-semibold tracking-tight text-foreground flex items-center gap-4">
             <div className="w-10 h-10 rounded-2xl bg-primary/5 dark:bg-primary/10 border border-primary/20 dark:border-primary/40 flex items-center justify-center">
                <Cpu className="w-5 h-5 text-primary" />
             </div>
             AI Providers
          </h2>
          <p className="text-muted-foreground/60 dark:text-muted-foreground/80 app-text-label max-w-lg">
             Orchestrate model priority and priority routing. Drag to reorder intelligence units for automatic failover.
          </p>
        </div>
        
        <div className="flex items-center gap-4">
          <Button onClick={fetchProviders} variant="outline" size="sm" className="border-border/30 dark:border-border/60 text-muted-foreground/40 dark:text-muted-foreground/70 hover:text-foreground rounded-2xl h-12 px-6 app-text-metadata transition-all">
            <RefreshCw className={`w-4 h-4 mr-3 ${loading ? 'animate-spin' : 'opacity-60'}`} />
            Refresh
          </Button>
          <Button onClick={() => { resetForm(); setShowProviderDialog(true); }} className="bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 h-12 px-10 rounded-2xl shadow-sm active:scale-95 transition-all app-text-metadata font-bold">
            <Plus className="w-4 h-4 mr-3" /> Add Provider
          </Button>
        </div>
      </div>

      {hasOrderChanged && (
        <div className="fixed bottom-12 right-12 z-50 animate-in slide-in-from-bottom-5">
          <Button
            onClick={handleSaveOrder}
            className="h-12 bg-white dark:bg-card text-black dark:text-foreground hover:bg-zinc-200 dark:hover:bg-secondary border border-transparent dark:border-border shadow-2xl shadow-primary/20 font-bold px-8 rounded-2xl flex items-center gap-3 scale-110 active:scale-100 transition-all"
            disabled={savingOrder}
          >
            {savingOrder ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5 opacity-60" />}
            {savingOrder ? 'Updating Priority...' : 'Commit Priority Sequence'}
          </Button>
        </div>
      )}

      {/* Grid Logic */}
      <DndContext sensors={contextSensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={providers.map(p => p.id || p.provider_name)} strategy={verticalListSortingStrategy}>
          <div className="space-y-4">
            {providers.map((provider, index) => (
              <SortableProviderItem
                key={provider.id || provider.provider_name}
                provider={provider}
                index={index}
                onEdit={handleEditProvider}
                onDelete={handleDelete}
                onToggle={handleToggle}
                onSetDefault={handleSetDefault}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {/* Safe State Handling */}
      {!loading && providers.length === 0 && (
        <div className="col-span-full py-24 text-center border-2 border-dashed border-border/20 dark:border-border/40 rounded-3xl bg-background-soft/40 dark:bg-card/20">
           <ShieldAlert className="w-12 h-12 mx-auto text-muted-foreground/20 dark:text-muted-foreground/40 mb-4" />
           <h3 className="text-lg font-semibold text-muted-foreground/40 dark:text-muted-foreground/60 uppercase tracking-wider">No Providers Configured</h3>
           <p className="text-sm text-muted-foreground/20 dark:text-muted-foreground/40 mt-1 mb-8">No AI providers have been added yet.</p>
           <Button onClick={() => setShowProviderDialog(true)} variant="outline" className="border-border/40 dark:border-border/60 text-muted-foreground/40 dark:text-muted-foreground/60 hover:text-foreground h-10 px-6 rounded-xl transition-all font-semibold uppercase tracking-wider text-[11px]">
              Add Provider
           </Button>
        </div>
      )}

      {/* Brain Config Dialog — Neural Provisioning */}
      <Dialog open={showProviderDialog} onOpenChange={setShowProviderDialog}>
        <DialogContent className="sm:max-w-[600px] bg-card border-border/60 dark:border-border rounded-[40px] p-0 overflow-hidden shadow-[0_32px_64px_-12px_rgba(0,0,0,0.15)] backdrop-blur-2xl">
          <div className="px-10 py-10 bg-secondary/30 dark:bg-background-soft/40 border-b border-border/30 dark:border-border/10">
            <DialogTitle className="text-3xl font-semibold tracking-tight flex items-center gap-4 text-foreground">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                 <Settings2 className="w-6 h-6 text-primary" />
              </div>
              {editingProvider ? 'Edit Provider' : 'Add Provider'}
            </DialogTitle>
            <DialogDescription className="app-text-metadata opacity-40 mt-3">
              Select an AI provider and model to configure as the primary provider for this workspace.
            </DialogDescription>
          </div>

          <div className="px-10 py-10 space-y-8">
            <div className="grid grid-cols-2 gap-8">
               <div className="space-y-3">
                  <Label className="app-text-metadata opacity-40 block">Provider Name *</Label>
                  <Input placeholder="openai, groq, local" className="bg-background-soft dark:bg-black/20 border-border/40 dark:border-border h-12 rounded-2xl app-text-label shadow-inner px-5" value={providerForm.provider_name} onChange={(e) => setProviderForm({ ...providerForm, provider_name: e.target.value })} />
               </div>
               <div className="space-y-3">
                  <Label className="app-text-metadata opacity-40 block">Model Name *</Label>
                  <Input placeholder="gpt-4o, llama-3" className="bg-background-soft dark:bg-black/20 border-border/40 dark:border-border h-12 rounded-2xl app-text-label shadow-inner px-5" value={providerForm.model_name} onChange={(e) => setProviderForm({ ...providerForm, model_name: e.target.value })} />
               </div>
            </div>

            <div className="space-y-3">
               <Label className="app-text-metadata opacity-40 block">API Base URL (Endpoint)</Label>
               <div className="flex gap-4">
                  <Input placeholder="http://core-infra:11434/v1" className="bg-background-soft dark:bg-black/20 border-border/40 dark:border-border h-12 rounded-2xl app-text-technical flex-1 shadow-inner px-5" value={providerForm.base_url} onChange={(e) => setProviderForm({ ...providerForm, base_url: e.target.value })} />
                  <Button variant="outline" className="h-12 w-12 rounded-2xl border-border/40 dark:border-border text-muted-foreground/40 dark:text-muted-foreground/60 hover:text-primary transition-all p-0 flex items-center justify-center shrink-0" onClick={async () => {
                    setIsTesting(true);
                    try {
                      const response = await fetch(`${API_BASE_URL}/llm/config/validate`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ base_url: providerForm.base_url, api_key: providerForm.api_key || 'dummy', provider_name: providerForm.provider_name })
                      });
                      const data = await response.json();
                      setTestResult({ success: data.success, message: data.success ? 'Synapse Active' : 'Link Failed' });
                    } catch {
                      setTestResult({ success: false, message: 'Grid Offline' });
                    } finally { setIsTesting(false); }
                  }}>
                    {isTesting ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Activity className="w-5 h-5 opacity-40 dark:opacity-70" />}
                  </Button>
               </div>
               {testResult && (
                 <div className={`app-text-technical flex items-center gap-2 px-1 ${testResult.success ? 'text-emerald-500' : 'text-red-500'}`}>
                   <div className={`w-1.5 h-1.5 rounded-full ${testResult.success ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-red-500'}`} />
                   {testResult.message}
                 </div>
               )}
            </div>

            <div className="space-y-3">
               <Label className="app-text-metadata opacity-40 block">API Key</Label>
               <div className="relative group">
                  <Input type={showTokens ? "text" : "password"} placeholder="sk-uI8v..." className="bg-background-soft dark:bg-black/20 border-border/40 dark:border-border h-12 rounded-2xl app-text-technical pr-14 shadow-inner px-5" value={providerForm.api_key} onChange={(e) => setProviderForm({ ...providerForm, api_key: e.target.value })} />
                  <button onClick={() => setShowTokens(!showTokens)} className="absolute right-5 top-1/2 -translate-y-1/2 text-muted-foreground/20 dark:text-muted-foreground/40 hover:text-primary transition-colors">
                    {showTokens ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
               </div>
            </div>
          </div>

          <div className="px-10 py-10 bg-secondary/30 dark:bg-background-soft/40 border-t border-border/30 dark:border-border/10 flex items-center justify-end gap-6 mt-auto">
            <Button variant="ghost" className="text-muted-foreground/40 dark:text-muted-foreground/70 hover:text-foreground app-text-metadata h-12 px-8 rounded-2xl transition-all" onClick={resetForm}>Cancel</Button>
            <Button onClick={editingProvider ? () => handleUpdateProvider(editingProvider.id || editingProvider.provider_name) : handleCreateProvider} className="bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 h-12 px-12 rounded-2xl shadow-sm active:scale-95 transition-all app-text-metadata font-bold">
              {editingProvider ? 'Save Changes' : 'Add Provider'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProviderManager;

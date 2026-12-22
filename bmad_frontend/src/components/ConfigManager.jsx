import React, { useState, useEffect } from 'react';
import { API_BASE_URL, getApiUrl } from '../config/environment.js';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { 
  RefreshCw, 
  Save, 
  RotateCcw, 
  Download, 
  Upload, 
  Server, 
  Settings, 
  Settings2, 
  Globe, 
  Cpu, 
  Activity, 
  Zap,
  ShieldCheck,
  ChevronRight,
  Monitor,
  Database,
  ArrowRight,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Terminal,
  Command,
  LayoutGrid
} from 'lucide-react';
import configManager from '../config/configManager.js';
import authService from '../services/authService.js';

// Reusable Provider Icon to match ProviderManager.jsx styling
const ProviderSmallIcon = ({ name, className = "w-4 h-4" }) => {
  const n = name?.toLowerCase() || '';
  if (n.includes('openai')) return <Zap className={`${className} text-emerald-500`} />;
  if (n.includes('gemini') || n.includes('google')) return <Globe className={`${className} text-blue-500`} />;
  if (n.includes('anthropic') || n.includes('claude')) return <Cpu className={`${className} text-orange-500`} />;
  if (n.includes('groq')) return <Zap className={`${className} text-amber-500`} />;
  if (n.includes('local') || n.includes('ollama')) return <Terminal className={`${className} text-slate-500`} />;
  return <Command className={`${className} text-muted-foreground`} />;
};

const ConfigManager = () => {
  const [config, setConfig] = useState({ project_name: '', api_keys: [] });
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [keyStatus, setKeyStatus] = useState(null);
  const [dynamicProviders, setDynamicProviders] = useState(['gemini', 'openai', 'anthropic', 'groq', 'ollama', 'local', 'deepseek']);
  const [showTokens, setShowTokens] = useState({});
  const [newKey, setNewKey] = useState({ api_key: '', provider: 'gemini', model: 'gemini-2.5-flash' });

  useEffect(() => {
    loadCurrentConfig();
    fetchDynamicProviders();
  }, []);

  const fetchDynamicProviders = async () => {
    try {
      const res = await fetch(getApiUrl('configuration/providers'), {
        headers: { ...authService.getAuthHeader() }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.providers && data.providers.length > 0) {
          // Normalize to lowercase, remove duplicates, and sort
          setDynamicProviders(prev => {
            const combined = [...prev, ...data.providers]
              .map(p => p.toLowerCase().trim())
              .filter((v, i, a) => a.indexOf(v) === i);
            return combined.sort();
          });
        }
      }
    } catch (e) {
      console.error("Failed to fetch dynamic providers", e);
    }
  };

  const loadCurrentConfig = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(getApiUrl('configuration'), {
        headers: { ...authService.getAuthHeader() }
      });
      if (res.ok) {
        const data = await res.json();
        // Ensure keys are objects and provider names are lowercase
        const normalizedKeys = (data.api_keys || []).map(k => {
          if (typeof k === 'string') return { api_key: k, provider: 'gemini', model: 'gemini-2.5-flash' };
          return { ...k, provider: k.provider?.toLowerCase() || 'gemini' };
        });
        setConfig({ ...data, api_keys: normalizedKeys });
      }
      await fetchKeyStatus();
    } catch (error) {
      showMessage('error', `Failed to load configuration: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchKeyStatus = async () => {
    try {
      const res = await fetch(getApiUrl('keys/status'), {
        headers: { ...authService.getAuthHeader() }
      });
      if (res.ok) {
        const data = await res.json();
        setKeyStatus(data);
      }
    } catch (e) {
      console.error("Failed to fetch key status", e);
    }
  };

  const handleAddKey = () => {
    if (!newKey.api_key) return;
    setConfig(prev => ({
      ...prev,
      api_keys: [...prev.api_keys, { ...newKey }]
    }));
    setNewKey({ api_key: '', provider: newKey.provider, model: newKey.model });
  };

  const handleRemoveKey = (index) => {
    setConfig(prev => ({
      ...prev,
      api_keys: prev.api_keys.filter((_, i) => i !== index)
    }));
  };

  const handleUpdateKeySlot = (index, field, value) => {
    setConfig(prev => {
      const newKeys = [...prev.api_keys];
      newKeys[index] = { ...newKeys[index], [field]: value };
      return { ...prev, api_keys: newKeys };
    });
  };

  const handleResetApiKeys = async () => {
    if (!window.confirm("Are you sure you want to reset all exhausted API keys?")) return;
    
    setIsLoading(true);
    try {
      const res = await fetch(getApiUrl('configuration/reset-keys'), {
        method: "POST",
        headers: { ...authService.getAuthHeader() }
      });
      const data = await res.json();
      if (data.success) {
        showMessage('success', data.message);
        fetchKeyStatus();
      } else {
        throw new Error(data.error || "Reset failed");
      }
    } catch (error) {
      showMessage('error', `Reset failed: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveConfig = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(getApiUrl('configuration'), {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...authService.getAuthHeader() 
        },
        body: JSON.stringify(config)
      });
      
      const data = await res.json();
      if (res.ok) {
        showMessage('success', 'Intelligence Configuration Synchronized!');
        loadCurrentConfig();
      } else {
        throw new Error(data.error || 'Sync failed');
      }
    } catch (error) {
      showMessage('error', `Save failed: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const toggleTokenVisibility = (key) => {
    setShowTokens(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="max-w-[1200px] mx-auto space-y-8 pb-12 animate-in fade-in duration-500">
      {/* Strategic Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 py-8 border-b border-border/20">
        <div className="space-y-3">
          <h2 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
             <div className="w-10 h-10 rounded-2xl bg-primary/5 border border-primary/20 flex items-center justify-center">
                <Settings className="w-5 h-5 text-primary" />
             </div>
             Intelligence Registry
          </h2>
          <p className="app-text-label opacity-60 max-w-lg leading-relaxed">
             Provision and synchronize model endpoints across your multi-agent infrastructure.
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <Button onClick={loadCurrentConfig} disabled={isLoading} variant="outline" size="sm" className="border-border/20 text-muted-foreground/40 hover:text-foreground rounded-2xl h-12 px-6 app-text-metadata transition-all">
            <RefreshCw className={`w-4 h-4 mr-3 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh Units
          </Button>
          <Button onClick={handleSaveConfig} disabled={isLoading} className="bg-primary text-primary-foreground font-semibold h-12 px-10 rounded-2xl shadow-2xl shadow-primary/20 active:scale-95 transition-all app-text-metadata">
            {isLoading ? <RefreshCw className="w-4 h-4 animate-spin mr-3" /> : <Save className="w-4 h-4 mr-3" />}
            Commit Configuration
          </Button>
        </div>
      </div>

      {/* Global Status Banner */}
      {message.text && (
        <div className={`p-5 rounded-[20px] border animate-in slide-in-from-top-2 flex items-center gap-4 app-text-label uppercase tracking-widest ${message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600' : 'bg-red-500/10 border-red-500/20 text-red-600'}`}>
           <Activity className="w-4 h-4" />
           {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Health & Control */}
        <div className="lg:col-span-1 space-y-8">
           <Card className="bg-card/30 backdrop-blur-md border border-border/40 rounded-[32px] overflow-hidden shadow-sm">
              <CardHeader className="bg-secondary/10 border-b border-border/10 px-8 py-6">
                 <CardTitle className="app-text-metadata opacity-40 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-primary/40" /> Grid Health
                 </CardTitle>
              </CardHeader>
              <CardContent className="p-8 space-y-10">
                  {keyStatus && (
                    <div className="space-y-8">
                      <div className="flex items-center justify-between">
                         <div className="space-y-1">
                            <div className="text-3xl font-bold tracking-tighter">{keyStatus.active_keys}</div>
                            <div className="app-text-technical text-emerald-500">Operational Units</div>
                         </div>
                         <div className="text-right space-y-1">
                            <div className="text-3xl font-bold text-muted-foreground/20 tracking-tighter">{keyStatus.exhausted_keys}</div>
                            <div className="app-text-technical text-rose-500/40">Exhausted</div>
                         </div>
                      </div>
                      
                      <div className="h-2 w-full bg-secondary/30 rounded-full overflow-hidden flex shadow-inner">
                         <div className="h-full bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.4)]" style={{ width: `${(keyStatus.active_keys/keyStatus.total_keys)*100}%` }} />
                         <div className="h-full bg-rose-500/10" style={{ width: `${(keyStatus.exhausted_keys/keyStatus.total_keys)*100}%` }} />
                      </div>

                      {keyStatus.exhausted_keys > 0 && (
                        <Button onClick={handleResetApiKeys} variant="outline" className="w-full border-rose-500/20 text-rose-600 hover:bg-rose-500/10 h-14 rounded-2xl app-text-metadata font-bold transition-all">
                           <RotateCcw className="w-4 h-4 mr-3" /> Reset Engine Quotas
                        </Button>
                      )}
                    </div>
                  )}

                  <div className="pt-8 border-t border-border/10 space-y-5">
                   <div className="app-text-metadata opacity-30 mb-2">Provider Status</div>
                     {keyStatus?.providers_status && Object.entries(keyStatus.providers_status).map(([name, stat]) => (
                       <div key={name} className="flex items-center justify-between p-1">
                          <div className="flex items-center gap-3">
                             <div className="p-1.5 rounded-lg bg-background border border-border/10">
                                <ProviderSmallIcon name={name} className="w-3 h-3" />
                             </div>
                             <span className="app-text-metadata capitalize text-foreground/80">{name}</span>
                          </div>
                          <span className="app-text-technical opacity-30">{stat.total - stat.exhausted}/{stat.total} ACTIVE</span>
                       </div>
                     ))}
                  </div>
              </CardContent>
           </Card>

           <Card className="bg-card/30 backdrop-blur-md border border-border/40 rounded-[32px] overflow-hidden shadow-sm">
               <CardHeader className="bg-secondary/10 border-b border-border/10 px-8 py-5">
                  <CardTitle className="app-text-technical opacity-30">Persistence Registry</CardTitle>
               </CardHeader>
              <CardContent className="p-6 grid grid-cols-2 gap-4">
                 <Button variant="ghost" className="h-16 border border-border/10 rounded-2xl flex flex-col gap-1.5 items-center justify-center hover:bg-background-soft transition-all group">
                    <Download className="w-4 h-4 text-muted-foreground/30 group-hover:text-primary transition-colors" />
                    <span className="app-text-technical opacity-20">Export Registry</span>
                 </Button>
                 <Button variant="ghost" className="h-16 border border-border/10 rounded-2xl flex flex-col gap-1.5 items-center justify-center hover:bg-background-soft transition-all relative group">
                    <Upload className="w-4 h-4 text-muted-foreground/30 group-hover:text-primary transition-colors" />
                    <span className="app-text-technical opacity-20">Import Sync</span>
                    <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" />
                 </Button>
              </CardContent>
           </Card>
        </div>

        {/* Right Column: Key Management Table */}
        <div className="lg:col-span-2 space-y-6">
           <Card className="bg-card/20 backdrop-blur-xl border border-border/40 rounded-[44px] overflow-hidden shadow-2xl">
              <CardHeader className="px-10 py-10 bg-secondary/10 border-b border-border/10">
                 <div className="flex items-center justify-between">
                     <div className="space-y-1.5">
                        <CardTitle className="text-2xl font-bold tracking-tight">Provisioned Endpoints</CardTitle>
                        <CardDescription className="app-text-technical opacity-40">Global Multi-Agent Synapse</CardDescription>
                     </div>
                     <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 py-1.5 rounded-xl app-text-metadata">
                        {config.api_keys.length} Registered
                     </Badge>
                 </div>
              </CardHeader>
              
              <CardContent className="p-0">
                 {/* Table Header */}
                  <div className="grid grid-cols-12 gap-5 px-10 py-6 bg-background-soft/20 border-b border-border/10 app-text-technical opacity-30">
                     <div className="col-span-3">Provider / Neural Arch</div>
                     <div className="col-span-7">API Credentials</div>
                     <div className="col-span-2 text-right pr-2">Control</div>
                  </div>

                 {/* Key Slots - Dynamic Card List */}
                 <div className="p-8 space-y-6 max-h-[600px] overflow-y-auto scrollbar-hide">
                    {config.api_keys.map((keyObj, idx) => (
                      <Card key={idx} className="bg-background/40 backdrop-blur-sm border border-border/10 rounded-[24px] overflow-hidden group hover:border-primary/20 transition-all shadow-sm">
                         <div className="p-6">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2">
                                   <div className="w-2 h-2 rounded-full bg-primary/40 animate-pulse" />
                                   <span className="app-text-technical opacity-30">Key Slot {idx + 1}</span>
                                </div>
                               <Button onClick={() => handleRemoveKey(idx)} variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 text-rose-500/20 hover:text-rose-500 hover:bg-rose-500/5 rounded-xl h-8 w-8 p-0 transition-all">
                                  <Trash2 className="w-3.5 h-3.5" />
                               </Button>
                            </div>

                            <div className="grid grid-cols-12 gap-6 items-end">
                               {/* API Key Input */}
                               <div className="col-span-12 md:col-span-5 space-y-2">
                                  <Label className="app-text-technical opacity-30 ml-1">API Credentials</Label>
                                  <div className="flex gap-3 bg-secondary/20 p-2 rounded-2xl border border-border/5 group-hover:border-primary/10 transition-all">
                                     <Input 
                                        type={showTokens[idx] ? "text" : "password"}
                                        value={keyObj.api_key}
                                        onChange={(e) => handleUpdateKeySlot(idx, 'api_key', e.target.value)}
                                        className="bg-transparent border-none h-10 app-text-technical text-muted-foreground/60 focus-visible:ring-0 shadow-none px-2"
                                     />
                                     <button onClick={() => toggleTokenVisibility(idx)} className="text-muted-foreground/20 hover:text-primary transition-all pr-2">
                                        {showTokens[idx] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                     </button>
                                  </div>
                               </div>

                               {/* Model Input */}
                               <div className="col-span-12 md:col-span-4 space-y-2">
                                  <Label className="app-text-technical opacity-30 ml-1">Model Architecture</Label>
                                   <Input 
                                     placeholder="gemini-2.5-flash..."
                                     value={keyObj.model}
                                     onChange={(e) => handleUpdateKeySlot(idx, 'model', e.target.value)}
                                     className="h-14 bg-background border-border/10 rounded-2xl app-text-technical px-5 focus:ring-primary/20 transition-all"
                                   />
                               </div>

                               {/* Provider Selector */}
                               <div className="col-span-12 md:col-span-3 space-y-2">
                                  <Label className="app-text-technical opacity-30 ml-1">Provider</Label>
                                  <Select 
                                     value={keyObj.provider} 
                                     onValueChange={(val) => handleUpdateKeySlot(idx, 'provider', val)}
                                   >
                                      <SelectTrigger className="h-14 bg-background border-border/10 rounded-2xl shadow-sm focus:ring-primary/20 transition-all app-text-metadata capitalize">
                                        <div className="flex items-center gap-2">
                                           <ProviderSmallIcon name={keyObj.provider} className="w-3.5 h-3.5" />
                                           <SelectValue placeholder="Select" />
                                        </div>
                                     </SelectTrigger>
                                     <SelectContent className="rounded-2xl border-border/20 shadow-2xl backdrop-blur-xl">
                                        {dynamicProviders.map(p => (
                                           <SelectItem key={p} value={p} className="rounded-xl mx-2 my-1">
                                              <div className="flex items-center gap-3">
                                                 <ProviderSmallIcon name={p} className="w-3.5 h-3.5" />
                                                 <span className="app-text-metadata capitalize">{p}</span>
                                              </div>
                                           </SelectItem>
                                        ))}
                                     </SelectContent>
                                  </Select>
                               </div>
                            </div>
                         </div>
                      </Card>
                    ))}

                    {config.api_keys.length === 0 && (
                       <div className="py-24 text-center opacity-10 space-y-4">
                          <LayoutGrid className="w-16 h-16 mx-auto stroke-[1]" />
                          <div className="app-text-technical">Grid Offline</div>
                       </div>
                    )}
                 </div>

                 {/* Provisioning Form - For adding new slots */}
                 <div className="p-10 bg-primary/5 border-t border-border/10">
                    <Button 
                      onClick={() => {
                        setConfig(prev => ({
                          ...prev,
                          api_keys: [...prev.api_keys, { api_key: '', provider: 'gemini', model: 'gemini-2.5-flash' }]
                        }));
                      }}
                      className="w-full h-14 bg-background border-2 border-dashed border-primary/20 text-primary/40 hover:text-primary hover:border-primary/40 hover:bg-primary/5 rounded-[24px] font-bold uppercase tracking-[0.2em] transition-all"
                    >
                       <Plus className="w-5 h-5 mr-3" /> Add AI Synapse Slot
                    </Button>
                 </div>
              </CardContent>
           </Card>

            <div className="flex items-center justify-between px-6 pt-4">
               <div className="flex items-center gap-4 app-text-technical opacity-20">
                 <div className="flex -space-x-2">
                    <div className="w-6 h-6 rounded-full bg-emerald-500 border-2 border-background shadow-inner" />
                    <div className="w-6 h-6 rounded-full bg-blue-500 border-2 border-background shadow-inner" />
                    <div className="w-6 h-6 rounded-full bg-orange-500 border-2 border-background shadow-inner" />
                 </div>
                  Intelligence Sync Active
               </div>
               <Button onClick={handleSaveConfig} variant="ghost" className="h-12 app-text-technical text-primary hover:bg-primary/10 rounded-2xl transition-all group">
                 Commit to Registry <ChevronRight className="w-5 h-5 ml-3 group-hover:translate-x-1 transition-transform" />
              </Button>
           </div>
        </div>
      </div>
    </div>
  );
};

export default ConfigManager;

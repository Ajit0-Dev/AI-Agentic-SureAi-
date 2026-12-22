import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { 
  Plus, 
  Trash2, 
  Save, 
  RefreshCw, 
  Loader2, 
  Eye, 
  EyeOff, 
  Database, 
  RotateCcw, 
  ShieldCheck, 
  Zap, 
  Search, 
  Activity, 
  Key,
  Star
} from 'lucide-react';
import { API_BASE_URL } from '../../config/environment';
import providerService from '../Provider/providerService';
import { useAuth } from '../../context/AuthContext';

const ConfigurationManager = ({ showNotification }) => {
    const { user, getAuthHeader } = useAuth();
    const isSuperadmin = user?.role === 'SUPERADMIN';
    const [projectName, setProjectName] = useState('');
    const [apiKeys, setApiKeys] = useState([{ key: '', provider: 'gemini', model: 'gemini-1.5-flash' }]);
    const [showKeys, setShowKeys] = useState([false]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isResetting, setIsResetting] = useState(false);
    const [availableProviders, setAvailableProviders] = useState([
        { id: 'gemini', label: 'Google Gemini' },
        { id: 'openai', label: 'OpenAI' },
        { id: 'groq', label: 'Groq' },
    ]);

    useEffect(() => {
        fetchConfiguration();
        fetchAvailableProviders();
    }, []);

    const fetchAvailableProviders = async () => {
        try {
            const data = await providerService.getProviders();
            let list = Array.isArray(data) ? data : (data.configs || data.providers || []);
            if (list.length > 0) {
                const uniqueNames = [...new Set(list.map(p => p.provider_name))].sort();
                const formattedProviders = uniqueNames.map(name => ({
                    id: name.toLowerCase(),
                    label: name.charAt(0).toUpperCase() + name.slice(1)
                }));
                // Merge with defaults if not already there
                const merged = [...formattedProviders];
                ['gemini', 'openai', 'groq'].forEach(def => {
                    if (!merged.find(p => p.id === def)) merged.push({ id: def, label: def.charAt(0).toUpperCase() + def.slice(1) });
                });
                setAvailableProviders(merged);
            }
        } catch (error) {
            console.error('Error fetching dynamic providers:', error);
        }
    };

    const fetchConfiguration = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/configuration`, {
                headers: { ...getAuthHeader() }
            });
            if (response.ok) {
                const data = await response.json();
                setProjectName(data.project_name || '');
                let rawKeys = data.api_keys && data.api_keys.length > 0 ? data.api_keys : [{ key: '', provider: 'gemini', model: 'gemini-1.5-flash' }];
                const keys = rawKeys.map(item => 
                    typeof item === 'string' 
                    ? { key: item, provider: 'gemini', model: 'gemini-1.5-flash' } 
                    : { ...item, model: item.model || 'gemini-1.5-flash' }
                );
                setApiKeys(keys);
                setShowKeys(new Array(keys.length).fill(false));
            } else {
                showNotification('Failed to sync manifest', 'error');
            }
        } catch (error) {
            showNotification('Link Offline', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddKey = () => {
        setApiKeys([...apiKeys, { key: '', provider: 'gemini', model: 'gemini-1.5-flash' }]);
        setShowKeys([...showKeys, false]);
    };

    const handleRemoveKey = (index) => {
        const newKeys = apiKeys.filter((_, i) => i !== index);
        const newShow = showKeys.filter((_, i) => i !== index);
        setApiKeys(newKeys.length > 0 ? newKeys : [{ key: '', provider: 'gemini', model: 'gemini-1.5-flash' }]);
        setShowKeys(newShow.length > 0 ? newShow : [false]);
    };

    const handleToggleVisibility = (index) => {
        const newShow = [...showKeys];
        newShow[index] = !newShow[index];
        setShowKeys(newShow);
    };

    const handleKeyChange = (index, field, value) => {
        const newKeys = [...apiKeys];
        const currentItem = { ...newKeys[index], [field]: value };
        
        // Auto-detect provider ONLY if changing the key manually
        if (field === 'key' && value) {
            if (value.startsWith('sk-')) {
                currentItem.provider = 'openai';
                currentItem.model = 'gpt-4o';
            } else if (value.startsWith('gsk_')) {
                currentItem.provider = 'groq';
                currentItem.model = 'llama-3.3-70b-versatile';
            } else if (value.startsWith('AIza')) {
                currentItem.provider = 'gemini';
                currentItem.model = 'gemini-1.5-flash';
            }
        }
        
        newKeys[index] = currentItem;
        setApiKeys(newKeys);
    };

    const handleResetKeys = async () => {
        setIsResetting(true);
        try {
            const response = await fetch(`${API_BASE_URL}/configuration/reset-keys`, { 
                method: 'POST',
                headers: { ...getAuthHeader() }
            });
            if (response.ok) {
                showNotification('Configuration reset', 'success');
                fetchConfiguration();
            } else {
                showNotification('Reset rejected', 'error');
            }
        } finally {
            setIsResetting(false);
        }
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            const filteredKeys = apiKeys.filter(item => item.key.trim() !== '');
            const response = await fetch(`${API_BASE_URL}/configuration`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    ...getAuthHeader()
                },
                body: JSON.stringify({ project_name: projectName, api_keys: filteredKeys }),
            });
            if (response.ok) {
                showNotification('Infrastructure config committed', 'success');
                fetchConfiguration();
            }
        } finally {
            setIsSaving(false);
        }
    };

    if (!isSuperadmin) {
        return (
            <div className="flex flex-col items-center justify-center py-24 text-center">
                <ShieldCheck className="w-12 h-12 text-red-500/40 mb-4" />
                <h3 className="text-xl font-bold text-foreground mb-2">Access Restricted</h3>
                <p className="text-white/40 text-sm max-w-xs">Administrative oversight is required to modify global system configurations.</p>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center py-24">
                <Loader2 className="w-10 h-10 animate-spin text-blue-500 mb-4" />
                <p className="text-white/40 uppercase tracking-wider text-xs font-semibold font-mono">Loading configuration...</p>
            </div>
        );
    }

    return (
        <div className="max-w-[1200px] mx-auto space-y-8 pb-12 animate-in fade-in duration-500">
            {/* Header Strategy */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 py-8 border-b border-border/30 dark:border-border/10">
                <div className="space-y-4">
                    <h2 className="text-4xl font-semibold tracking-tight text-foreground flex items-center gap-4">
                        <div className="w-10 h-10 rounded-2xl bg-blue-500/5 dark:bg-blue-500/10 border border-blue-500/20 dark:border-blue-500/40 flex items-center justify-center">
                            <Database className="w-5 h-5 text-blue-500" />
                        </div>
                        Configuration
                    </h2>
                    <p className="text-muted-foreground/60 dark:text-muted-foreground/80 text-sm max-w-lg leading-relaxed font-medium">
                        Manage global configuration settings and API keys to ensure reliable, continuous AI operation.
                    </p>
                </div>
                
                <div className="flex items-center gap-4">
                    <Button variant="outline" size="sm" onClick={fetchConfiguration} className="border-border/30 dark:border-border/60 text-muted-foreground/40 dark:text-muted-foreground/70 hover:text-foreground rounded-2xl h-12 px-6 font-semibold uppercase tracking-wider text-[10px] transition-all">
                        <RefreshCw className="w-4 h-4 mr-3 opacity-60" />
                        Refresh
                    </Button>
                    <Button onClick={handleSave} disabled={isSaving} className="bg-blue-600 dark:bg-blue-700 hover:bg-blue-500 text-white font-semibold h-12 px-10 rounded-2xl shadow-2xl shadow-blue-500/20 active:scale-95 transition-all text-xs uppercase tracking-wider">
                        {isSaving ? <Loader2 className="w-4 h-4 mr-3 animate-spin" /> : <Save className="w-4 h-4 mr-3" />}
                        Save Settings
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Project Identity */}
                <div className="lg:col-span-1 space-y-8">
                    <Card className="bg-card/50 backdrop-blur-sm border border-border/60 dark:border-border rounded-[32px] overflow-hidden shadow-sm hover:shadow-md transition-all">
                        <CardHeader className="bg-secondary/30 dark:bg-secondary/10 border-b border-border/30 dark:border-border/10 py-5">
                            <CardTitle className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/40 dark:text-muted-foreground/70 flex items-center gap-2">
                                <Activity className="w-3.5 h-3.5 text-blue-500" /> Project Identity
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-8">
                            <div className="space-y-4">
                                <Label className="text-[10px] font-semibold uppercase text-muted-foreground/30 dark:text-muted-foreground/60 tracking-wider">Project Name</Label>
                                <Input
                                    id="project-name"
                                    placeholder="Enter identifier..."
                                    value={projectName}
                                    onChange={(e) => setProjectName(e.target.value)}
                                    className="bg-secondary/5 dark:bg-black/20 border border-border/40 focus:ring-1 focus:ring-blue-500/50 h-12 rounded-2xl px-5 font-medium shadow-inner backdrop-blur-sm"
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-card/50 backdrop-blur-sm border border-border/60 dark:border-border rounded-[32px] overflow-hidden opacity-80 hover:opacity-100 transition-all shadow-sm">
                         <CardHeader className="bg-secondary/30 dark:bg-secondary/10 border-b border-border/30 dark:border-border/10 py-5">
                            <CardTitle className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/40 dark:text-muted-foreground/70 flex items-center gap-2">
                                <Zap className="w-3.5 h-3.5 text-amber-500" /> System Health
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-8 space-y-5">
                           <div className="flex items-center justify-between">
                              <span className="text-[10px] text-muted-foreground/40 dark:text-muted-foreground/70 uppercase font-semibold tracking-wider">Key Rotation:</span>
                              <Badge variant="outline" className="text-[9px] font-semibold uppercase tracking-wider border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 py-0.5 px-2.5 rounded-lg">Stable</Badge>
                           </div>
                           <div className="flex items-center justify-between">
                              <span className="text-[10px] text-muted-foreground/40 dark:text-muted-foreground/70 uppercase font-semibold tracking-wider">Active Provider:</span>
                              <Badge variant="outline" className="text-[9px] font-semibold uppercase tracking-wider border-blue-500/20 bg-blue-500/5 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 py-0.5 px-2.5 rounded-lg">Slot 01</Badge>
                           </div>
                           <p className="text-[10px] text-muted-foreground/20 dark:text-muted-foreground/40 italic font-medium leading-relaxed pt-4 border-t border-border/30 dark:border-border/10">
                              AI failover is managed automatically based on availability.
                           </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column: Key Rotation Manifest */}
                <div className="lg:col-span-2 space-y-8">
                    <Card className="bg-card/50 backdrop-blur-sm border border-border/60 dark:border-border rounded-[40px] overflow-hidden shadow-2xl shadow-blue-500/5">
                        <CardHeader className="bg-secondary/30 dark:bg-secondary/10 border-b border-border/30 dark:border-border/10 px-10 py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                            <div className="space-y-3">
                                <CardTitle className="text-2xl font-semibold text-foreground flex items-center gap-4 uppercase tracking-tight leading-none">
                                    <Key className="w-6 h-6 text-blue-500" />
                                    API Keys
                                </CardTitle>
                                <CardDescription className="text-muted-foreground/30 dark:text-muted-foreground/60 text-[11px] font-medium uppercase tracking-wider">Add multiple API keys to enable automatic rotation when quota limits are reached.</CardDescription>
                            </div>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-10 rounded-xl text-[10px] uppercase font-semibold tracking-wider text-amber-600/60 dark:text-amber-500/60 hover:text-amber-600 hover:bg-amber-500/5 border border-amber-500/20 transition-all shrink-0 px-5"
                                onClick={handleResetKeys}
                                disabled={isResetting}
                            >
                                {isResetting ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-2" /> : <RotateCcw className="w-3.5 h-3.5 mr-2" />}
                                Reset Keys
                            </Button>
                        </CardHeader>
                        
                        <CardContent className="p-10 space-y-8">
                            <div className="space-y-6">
                                {apiKeys.map((item, index) => (
                                    <div key={index} className="group relative grid grid-cols-1 sm:grid-cols-12 items-end gap-6 p-6 bg-secondary/10 dark:bg-black/10 border border-border/40 rounded-[24px] transition-all hover:bg-secondary/20 dark:hover:bg-black/20 hover:border-blue-500/30 dark:hover:border-blue-500/40 shadow-inner backdrop-blur-sm">
                                        <div className="sm:col-span-12 lg:col-span-5 space-y-4">
                                            <div className="flex items-center justify-between">
                                                <Label className="text-[10px] font-semibold uppercase text-muted-foreground/40 dark:text-muted-foreground/60 tracking-wider flex items-center gap-3">
                                                    {index === 0 ? <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500/20" /> : <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/20 dark:bg-muted-foreground/40" />}
                                                    {index === 0 ? 'Primary Key' : `Key Slot ${index + 1}`}
                                                </Label>
                                                <Badge variant="outline" className="text-[9px] font-semibold uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity border-emerald-500/20 dark:border-emerald-500/40 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-lg">Active</Badge>
                                            </div>
                                            <div className="relative">
                                                <Input
                                                    type={showKeys[index] ? "text" : "password"}
                                                    placeholder={`sk-••••••••••••••••••••••••••••••`}
                                                    value={item.key || ''}
                                                    onChange={(e) => handleKeyChange(index, 'key', e.target.value)}
                                                    className="bg-card dark:bg-black/20 border border-border/40 h-12 pr-12 font-mono text-[11px] text-foreground/70 focus:ring-1 focus:ring-blue-500/50 rounded-2xl px-5 shadow-sm transition-all"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleVisibility(index)}
                                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground/20 dark:text-muted-foreground/40 hover:text-blue-500 transition-colors"
                                                >
                                                    {showKeys[index] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="sm:col-span-5 lg:col-span-3 space-y-4">
                                            <Label className="text-[10px] font-semibold uppercase text-muted-foreground/40 dark:text-muted-foreground/60 tracking-wider">Model Name</Label>
                                            <Input
                                                placeholder={`gemini-1.5-pro`}
                                                value={item.model || ''}
                                                onChange={(e) => handleKeyChange(index, 'model', e.target.value)}
                                                className="bg-card dark:bg-black/20 border border-border/40 h-12 rounded-2xl px-5 text-sm text-foreground/70 font-medium focus:ring-1 focus:ring-blue-500/50 shadow-sm transition-all"
                                            />
                                        </div>

                                        <div className="sm:col-span-5 lg:col-span-3 space-y-4">
                                            <Label className="text-[10px] font-semibold uppercase text-muted-foreground/40 dark:text-muted-foreground/60 tracking-wider">Provider</Label>
                                            <div className="relative">
                                                <select
                                                    className="w-full h-12 bg-card dark:bg-black/20 border border-border/40 rounded-2xl px-5 text-sm text-foreground/70 font-medium focus:ring-1 focus:ring-blue-500/50 outline-none transition-all appearance-none cursor-pointer shadow-sm"
                                                    value={item.provider || 'gemini'}
                                                    onChange={(e) => handleKeyChange(index, 'provider', e.target.value)}
                                                >
                                                    {availableProviders.map(p => (
                                                        <option key={p.id} value={p.id}>{p.label}</option>
                                                    ))}
                                                </select>
                                                <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none opacity-20">
                                                    <RotateCcw className="w-3.5 h-3.5" />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="sm:col-span-2 lg:col-span-1 flex items-end justify-end">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-12 w-12 rounded-2xl text-muted-foreground/10 dark:text-muted-foreground/20 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/5 border border-border/10 dark:border-border/20 transition-all flex-shrink-0"
                                                onClick={() => handleRemoveKey(index)}
                                                disabled={apiKeys.length === 1 && item.key === ''}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <Button
                                variant="outline"
                                className="w-full h-16 border-dashed border-border/40 dark:border-border/60 text-muted-foreground/20 dark:text-muted-foreground/40 hover:text-foreground hover:border-blue-500/40 hover:bg-blue-500/5 rounded-2xl font-semibold uppercase tracking-wider text-[11px] transition-all"
                                onClick={handleAddKey}
                            >
                                <Plus className="w-4 h-4 mr-3" />
                                Add API Key
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default ConfigurationManager;

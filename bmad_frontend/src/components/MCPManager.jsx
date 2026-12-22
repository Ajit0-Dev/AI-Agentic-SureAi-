import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import {
  Plus,
  Trash2,
  Edit,
  Save,
  X,
  RefreshCw,
  Link,
  Activity,
  Settings2,
  Code2,
  Server,
  ChevronRight,
  Search,
  CheckCircle2,
  AlertCircle,
  Hash,
  ExternalLink,
  ShieldCheck,
  Command
} from 'lucide-react';
import { API_BASE_URL } from '../config/environment';

// --- Reusable Simple Form Component ---
const ServerForm = ({ server, onSave, onCancel, busy }) => {
  const [formData, setFormData] = useState(server || {
    name: '',
    url: '',
    type: 'sse',
    keywords: '',
    context: '',
    token: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="space-y-6 pt-4 animate-in fade-in slide-in-from-top-4 duration-300">
      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/60">Server Name</Label>
          <Input
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g. Gitea-Bridge"
            className="bg-background-soft border-border/40 text-sm focus:ring-1 focus:ring-primary/20 rounded-xl h-11"
          />
        </div>
        <div className="space-y-2">
          <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/60">Protocol</Label>
          <select
            name="type"
            value={formData.type}
            onChange={handleChange}
            className="w-full bg-background-soft border border-border/40 rounded-xl px-3 py-2.5 text-sm text-foreground focus:ring-1 focus:ring-primary/20 outline-none transition-all h-11 font-medium"
          >
            <option value="sse">SSE (Standard REST)</option>
            <option value="http">HTTP (Websocket/JSON)</option>
            <option value="stdio">STDIO (Local Command)</option>
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/60">{formData.type === 'stdio' ? 'Command' : 'Endpoint URL'}</Label>
        <div className="relative">
          <Link className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/30" />
          <Input
            name="url"
            value={formData.url}
            onChange={handleChange}
            placeholder={formData.type === 'stdio' ? "node ./mcp-server-gitea.js" : "https://your-mcp-server.com/sse"}
            className="pl-10 bg-background-soft border-border/40 text-sm focus:ring-1 focus:ring-primary/20 rounded-xl h-11"
          />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/60">Keywords (Comma Separated)</Label>
          <div className="relative">
            <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/30" />
            <Input
              name="keywords"
              value={formData.keywords}
              onChange={handleChange}
              placeholder="gitea, repo, git, issue"
              className="pl-10 bg-background-soft border-border/40 text-sm focus:ring-1 focus:ring-primary/20 rounded-xl h-11"
            />
          </div>
          <p className="text-[10px] text-muted-foreground/30 italic font-medium">Agents will find this server when users mention these terms.</p>
        </div>
        <div className="space-y-2">
          <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/60">Access Token (Optional)</Label>
          <div className="relative">
            <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/30" />
            <Input
              name="token"
              type="password"
              value={formData.token || ''}
              onChange={handleChange}
              placeholder="••••••••••••"
              className="pl-10 bg-background-soft border-border/40 text-sm focus:ring-1 focus:ring-primary/20 rounded-xl h-11"
            />
          </div>
        </div>
      </div>

      <div className="pt-6 border-t border-border/20 flex items-center justify-end gap-3">
        <Button variant="ghost" onClick={onCancel} className="text-muted-foreground/60 hover:text-foreground hover:bg-muted/30 h-10 px-6 rounded-xl font-semibold text-xs transition-all">Cancel</Button>
        <Button onClick={() => onSave(formData)} disabled={busy} className="bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 font-bold h-10 px-8 rounded-xl shadow-sm active:scale-95 transition-all text-xs">
          <Save className="w-4 h-4 mr-2" /> {server ? 'Save Changes' : 'Connect Server'}
        </Button>
      </div>
    </div>
  );
};

export default function MCPManager() {
  const [servers, setServers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingServer, setEditingServer] = useState(null);
  const [busy, setBusy] = useState(false);
  const [viewMode, setViewMode] = useState('DASHBOARD'); // DASHBOARD or JSON
  const [settingsJSON, setSettingsJSON] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const refreshAll = async () => {
    try {
      setBusy(true);
      const res = await fetch(`${API_BASE_URL}/surequoder/mcp/servers`);
      if (res.ok) {
        const data = await res.json();
        setServers(Array.isArray(data) ? data : []);
      }
      // Also fetch raw settings for JSON editor
      const sres = await fetch(`${API_BASE_URL}/mcp/settings`);
      if (sres.ok) {
        const sdata = await sres.json();
        setSettingsJSON(JSON.stringify(sdata.settings || {}, null, 2));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { refreshAll(); }, []);

  const handleSave = async (data) => {
    try {
      setBusy(true);
      const url = editingServer ? `${API_BASE_URL}/surequoder/mcp/server/${editingServer.id}` : `${API_BASE_URL}/surequoder/mcp/server`;
      const method = editingServer ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (res.ok) {
        setShowForm(false);
        setEditingServer(null);
        await refreshAll();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Remove this server connection?')) return;
    try {
      setBusy(true);
      const res = await fetch(`${API_BASE_URL}/surequoder/mcp/server/${id}`, { method: 'DELETE' });
      if (res.ok) await refreshAll();
    } finally {
      setBusy(false);
    }
  };

  const handleManualSave = async () => {
    try {
      const body = JSON.parse(settingsJSON || '{}');
      const res = await fetch(`${API_BASE_URL}/mcp/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (res.ok) await refreshAll();
    } catch {
      alert('Invalid JSON structure');
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto space-y-8 pb-12">
      {/* Platform Header — High Fidelity Industrial */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 py-8 border-b border-border/20">
        <div className="space-y-2">
          <h2 className="text-3xl font-semibold tracking-tight text-foreground flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-primary/5 border border-primary/10 flex items-center justify-center">
              <Activity className="w-4 h-4 text-primary" />
            </div>
            MCP Servers
          </h2>
          <p className="text-muted-foreground/60 text-sm max-w-lg leading-relaxed font-medium">
            Manage external tool connections and data sources to extend agent capabilities.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-secondary/40 p-1 rounded-xl border border-border/10">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('DASHBOARD')}
              className={`h-8 rounded-lg text-[11px] font-semibold uppercase tracking-wider transition-all px-4 ${viewMode === 'DASHBOARD' ? 'bg-card text-primary shadow-sm border border-border/10' : 'text-muted-foreground/60 hover:text-foreground'}`}
            >
              Dashboard
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('ADVANCED')}
              className={`h-8 rounded-lg text-[11px] font-semibold uppercase tracking-wider transition-all px-4 ${viewMode === 'ADVANCED' ? 'bg-card text-primary shadow-sm border border-border/10' : 'text-muted-foreground/60 hover:text-foreground'}`}
            >
              JSON
            </Button>
          </div>
          <Button onClick={() => { setEditingServer(null); setShowForm(true); }} className="bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 font-bold px-6 rounded-xl shadow-sm h-10 active:scale-95 transition-all text-xs">
            <Plus className="w-4 h-4 mr-2" /> Add Server
          </Button>
        </div>
      </div>

      {viewMode === 'DASHBOARD' ? (
        <>
          {/* Connection Overview */}
          {showForm || editingServer ? (
            <Card className="bg-card border-border/40 rounded-2xl overflow-hidden shadow-sm">
              <CardHeader className="bg-secondary/20 border-b border-border/10 px-8 py-6 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold text-foreground flex items-center gap-3">
                    <Settings2 className="w-4.5 h-4.5 text-primary" />
                    {editingServer ? `Configure Server: ${editingServer.name}` : 'Add MCP Server'}
                  </CardTitle>
                  <CardDescription className="text-[11px] text-muted-foreground/40 mt-0.5 font-medium">Configure parameters to connect this tool provider to your agents.</CardDescription>
                </div>
                <Button variant="ghost" size="icon" onClick={() => { setShowForm(false); setEditingServer(null); }} className="text-muted-foreground/30 hover:text-foreground hover:bg-muted/30 rounded-lg">
                  <X className="w-5 h-5" />
                </Button>
              </CardHeader>
              <CardContent className="p-8">
                <ServerForm
                  server={editingServer}
                  onSave={handleSave}
                  onCancel={() => { setShowForm(false); setEditingServer(null); }}
                  busy={busy}
                />
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="relative group flex-1 max-w-md">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/30 transition-colors" />
                  <Input
                    placeholder="Search connected servers..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="pl-11 bg-card border-border/30 rounded-xl focus:ring-1 focus:ring-primary/10 text-sm h-11 font-medium"
                  />
                </div>
                <Button variant="outline" onClick={refreshAll} disabled={busy} className="h-11 px-4 border-border/30 text-muted-foreground/40 hover:text-foreground hover:bg-secondary/40 rounded-xl transition-all">
                  <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
                </Button>
              </div>

              {/* Server Cards — Unit Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {servers
                  .filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()))
                  .map((s) => (
                    <Card key={s.id} className="group relative bg-card border border-border/40 hover:border-primary/20 transition-all duration-300 rounded-2xl overflow-hidden flex flex-col hover:shadow-md">
                      <CardHeader className="pb-4 px-6 pt-6">
                        <div className="flex items-start justify-between">
                          <div className={`w-11 h-11 rounded-xl bg-secondary/50 border border-border/20 flex items-center justify-center text-muted-foreground/60 transition-all duration-300`}>
                            <Server className="w-5 h-5" />
                          </div>
                          <Badge variant="outline" className={`text-[10px] font-semibold uppercase border-emerald-500/20 bg-emerald-500/5 text-emerald-600 rounded-md py-0.5 px-2`}>
                            Active
                          </Badge>
                        </div>
                        <div className="mt-5">
                          <CardTitle className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors leading-tight">{s.name}</CardTitle>
                          <CardDescription className="text-[10px] uppercase font-semibold text-muted-foreground/50 mt-1.5 flex items-center gap-2">
                            {s.type === 'sse' ? <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> : <Command className="w-3 h-3" />}
                            {s.type.toUpperCase()}
                          </CardDescription>
                        </div>
                      </CardHeader>
                      <CardContent className="flex-1 pb-6 px-6 space-y-4">
                        <div className="p-3 bg-secondary/30 rounded-xl border border-border/10">
                          <div className="text-[10px] font-semibold text-muted-foreground/40 uppercase tracking-wider mb-2 flex items-center gap-2 pb-1.5 border-b border-border/5">
                            <Hash className="w-3 h-3" /> Keywords
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {s.keywords ? s.keywords.split(',').map((k, i) => (
                              <Badge key={i} variant="secondary" className="bg-card text-foreground/70 text-[10px] font-medium border-border/20 px-2 py-0.5 rounded-md">
                                {k.trim()}
                              </Badge>
                            )) : <span className="text-[10px] text-muted-foreground/20 italic font-medium">No keywords</span>}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="text-[10px] font-semibold text-muted-foreground/40 uppercase tracking-wider flex items-center gap-2">
                            <Link className="w-3 h-3" /> Endpoint
                          </div>
                          <p className="text-[11px] text-muted-foreground/60 break-all leading-relaxed font-mono line-clamp-1 bg-secondary/20 p-2 rounded-lg border border-border/5">
                            {s.url}
                          </p>
                        </div>
                      </CardContent>
                      <div className="px-6 py-4 mt-auto border-t border-border/10 bg-secondary/10 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-all translate-y-1 group-hover:translate-y-0 duration-300">
                        <Button variant="ghost" size="sm" onClick={() => setEditingServer(s)} className="text-[11px] font-semibold text-muted-foreground/60 hover:text-primary hover:bg-primary/5 transition-all">
                          <Edit className="w-3.5 h-3.5 mr-2" /> Configure
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(s.id)} className="text-[11px] font-semibold text-red-500/60 hover:text-red-600 hover:bg-red-500/5 transition-all">
                          <Trash2 className="w-3.5 h-3.5 mr-2" /> Remove
                        </Button>
                      </div>
                    </Card>
                  ))}

                <div className="col-span-full py-24 text-center flex flex-col items-center border-2 border-dashed border-border/20 rounded-3xl">
                  <div className="w-16 h-16 rounded-3xl bg-secondary/20 border border-border/10 flex items-center justify-center mb-6">
                    <AlertCircle className="w-8 h-8 text-muted-foreground/20" />
                  </div>
                  <h3 className="text-xl font-semibold text-muted-foreground/60 mb-2">No servers connected</h3>
                  <p className="text-muted-foreground/40 text-sm max-w-sm mb-8">Add an MCP server to extend agent capabilities.</p>
                  <Button onClick={() => setShowForm(true)} variant="outline" className="border-border/30 hover:border-primary/30 text-muted-foreground/60 hover:text-foreground transition-all h-10 px-6 rounded-xl">
                    Add MCP Server
                  </Button>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        <Card className="bg-card border-border/40 rounded-2xl overflow-hidden shadow-sm">
          <CardHeader className="bg-secondary/20 border-b border-border/10 px-8 py-6">
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-lg font-semibold text-foreground flex items-center gap-3">
                  <Code2 className="w-4.5 h-4.5 text-amber-600" />
                  JSON Configuration
                </CardTitle>
                <CardDescription className="text-[11px] text-muted-foreground/40 mt-0.5 font-medium">Direct access to the server settings manifest.</CardDescription>
              </div>
              <div className="flex items-center gap-3">
                <Button variant="outline" size="sm" onClick={refreshAll} disabled={busy} className="border-border/30 h-9 px-4 gap-2 rounded-lg text-xs font-semibold text-muted-foreground/60 hover:text-foreground">
                  <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} /> Refresh
                </Button>
                <Button size="sm" onClick={handleManualSave} disabled={busy} className="bg-amber-600 hover:bg-amber-500 text-white h-9 px-5 gap-2 rounded-lg text-xs font-semibold shadow-sm active:scale-95 transition-all">
                  <Save className="w-3.5 h-3.5" /> Save Output
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-8">
            <div className="relative group">
              <div className="absolute top-4 right-6 text-[9px] font-semibold text-muted-foreground/20 uppercase tracking-wider pointer-events-none group-focus-within:text-amber-500/40 transition-colors">JSON Config</div>
              <Textarea
                rows={20}
                value={settingsJSON}
                onChange={(e) => setSettingsJSON(e.target.value)}
                className="bg-background-soft/80 border-border/20 text-xs font-mono p-8 rounded-[24px] focus:ring-1 focus:ring-amber-500/30 transition-all custom-scrollbar selection:bg-amber-500/30 lg:text-sm shadow-inner min-h-[500px]"
              />
            </div>
            <div className="mt-8 p-5 rounded-xl border border-amber-500/20 bg-amber-500/5 flex items-start gap-4">
              <div className="w-9 h-9 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                <AlertCircle className="w-4.5 h-4.5 text-amber-600" />
              </div>
              <div className="space-y-1">
                <h4 className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider">Configuration Warning</h4>
                <p className="text-[11px] text-amber-600/70 leading-relaxed font-medium">
                  Manual edits bypass validation. Ensure JSON structure and paths are correct. Syntax errors may disconnect tool access.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
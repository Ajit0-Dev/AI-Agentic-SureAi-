import React from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription, 
  DialogFooter 
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { 
  Plus, 
  Globe, 
  Shield, 
  Zap, 
  Info,
  Terminal,
  Activity,
  X
} from 'lucide-react';

const AddServerModal = ({ isOpen, onOpenChange, form, setForm, onSave, loading }) => {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] bg-card/95 backdrop-blur-xl border border-border/10 rounded-2xl p-0 overflow-hidden shadow-2xl">
        <div className="px-10 py-8 border-b border-border/10 bg-secondary/30">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                <Plus className="w-5 h-5" />
              </div>
              <DialogTitle className="text-xl font-semibold tracking-tight text-foreground">
                Mount Intelligence Unit
              </DialogTitle>
            </div>
          </div>
          <DialogDescription className="app-text-technical opacity-40 mt-1">
            Register a new MCP node to expand the swarm's operational toolset.
          </DialogDescription>
        </div>

        <div className="p-10 space-y-10 max-h-[70vh] overflow-y-auto custom-scrollbar">
          {/* Identity Section */}
          <div className="space-y-6">
            <div className="flex items-center gap-2 text-primary/60">
                <Terminal className="w-4 h-4" />
                <h4 className="app-text-technical">Identification</h4>
            </div>
            <div className="grid grid-cols-2 gap-8">
              <div className="space-y-3">
                <Label className="app-text-metadata opacity-40">Unit Name</Label>
                <Input 
                    className="bg-secondary/10 border-border/10 focus:ring-1 focus:ring-primary/20 h-12 rounded-xl app-text-label font-medium px-5 transition-all outline-none" 
                    placeholder="e.g. Gitea Engine" 
                    value={form.name} 
                    onChange={(e) => setForm({ ...form, name: e.target.value })} 
                />
              </div>
              <div className="space-y-3">
                <Label className="app-text-metadata opacity-40">Capabilities</Label>
                <Input 
                    className="bg-secondary/10 border-border/10 focus:ring-1 focus:ring-primary/20 h-12 rounded-xl app-text-label font-medium px-5 transition-all outline-none" 
                    placeholder="git, code, issues" 
                    value={form.keywords} 
                    onChange={(e) => setForm({ ...form, keywords: e.target.value })} 
                />
              </div>
            </div>
          </div>

          {/* Connection Section */}
          <div className="space-y-6">
            <div className="flex items-center gap-2 text-blue-500/60">
                <Globe className="w-4 h-4" />
                <h4 className="app-text-technical">Network Strategy</h4>
            </div>
            <div className="space-y-3">
              <Label className="app-text-metadata opacity-40">Endpoint URI</Label>
              <div className="relative group">
                <Input 
                    className="bg-secondary/10 border-border/10 focus:ring-1 focus:ring-primary/20 h-12 rounded-xl app-text-technical px-12 transition-all outline-none" 
                    placeholder="http://infra-node:8080/sse" 
                    value={form.url} 
                    onChange={(e) => setForm({ ...form, url: e.target.value })} 
                />
                <Activity className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8">
              <div className="space-y-3">
                <Label className="app-text-metadata opacity-40">Protocol</Label>
                <div className="relative">
                  <select
                    className="w-full h-12 bg-secondary/10 border border-border/10 rounded-xl px-5 app-text-label text-foreground/80 font-medium focus:ring-1 focus:ring-primary/20 outline-none transition-all appearance-none cursor-pointer"
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                  >
                    <option value="sse">SSE (Streaming)</option>
                    <option value="http">HTTP (Stateless)</option>
                  </select>
                  <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none opacity-40 text-primary">
                    <Zap className="w-4 h-4" />
                  </div>
                </div>
              </div>
              <div className="space-y-3">
                <Label className="app-text-metadata opacity-40">Access Token</Label>
                <div className="relative group">
                    <Input 
                        className="bg-secondary/10 border-border/10 focus:ring-1 focus:ring-primary/20 h-12 rounded-xl app-text-technical px-12 transition-all outline-none" 
                        type="password" 
                        placeholder="Security credential" 
                        value={form.token} 
                        onChange={(e) => setForm({ ...form, token: e.target.value })} 
                    />
                    <Shield className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
                </div>
              </div>
            </div>
          </div>

          {/* Context Section */}
          <div className="space-y-6">
            <div className="flex items-center gap-2 text-emerald-500/60">
                <Info className="w-4 h-4" />
                <h4 className="app-text-technical">Contextual Instruction</h4>
            </div>
            <div className="space-y-3">
              <textarea 
                className="w-full bg-secondary/10 border border-border/10 focus:ring-1 focus:ring-primary/20 min-h-[120px] py-4 px-5 rounded-xl app-text-technical leading-relaxed transition-all resize-none outline-none font-medium text-foreground/80" 
                placeholder="Describe operational boundaries..." 
                value={form.context} 
                onChange={(e) => setForm({ ...form, context: e.target.value })} 
              />
            </div>
          </div>
        </div>

        <div className="px-10 py-8 border-t border-border/10 flex items-center justify-end gap-4 bg-secondary/20">
          <Button 
            variant="ghost" 
            className="text-muted-foreground hover:text-foreground h-11 px-8 rounded-xl transition-all app-text-metadata" 
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button 
            onClick={onSave} 
            disabled={loading}
            className="bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 h-11 px-12 rounded-xl shadow-sm active:scale-95 transition-all app-text-metadata font-bold"
          >
            {loading ? 'Mounting...' : 'Mount Unit'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AddServerModal;

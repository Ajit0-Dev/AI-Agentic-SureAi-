import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { 
  Settings2, 
  ExternalLink, 
  ShieldCheck, 
  Eye, 
  EyeOff, 
  Trash2, 
  Save, 
  FileText,
  Globe,
  Zap,
  CheckCircle2,
  X,
  Shield
} from 'lucide-react';

const ServerDetailModal = ({ 
  server, 
  isOpen, 
  onOpenChange, 
  onSave, 
  onDelete, 
  form, 
  setForm 
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [showToken, setShowToken] = useState(false);

  if (!server) return null;

  const handleSave = async () => {
    await onSave(server.id);
    setIsEditing(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
        onOpenChange(open);
        if (!open) setIsEditing(false);
    }}>
      <DialogContent className="sm:max-w-[700px] bg-card/95 backdrop-blur-xl border border-border/10 rounded-2xl p-0 overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="px-10 py-8 border-b border-border/10 bg-secondary/30">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-primary/10 text-primary">
                    <Settings2 className="w-5 h-5" />
                </div>
                <div>
                   <DialogTitle className="text-2xl font-semibold tracking-tight text-foreground uppercase truncate max-w-[400px]">
                        {server.name}
                    </DialogTitle>
                    <DialogDescription className="app-text-technical opacity-40 mt-1">
                        System Intelligence Node Configuration
                    </DialogDescription>
                </div>
            </div>
            <Badge className="bg-emerald-500/10 text-emerald-500 border-none px-4 py-1.5 flex items-center gap-2 rounded-full app-text-metadata">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                NOMINAL
            </Badge>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto px-10 py-10 space-y-12 custom-scrollbar">
          
          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 gap-6">
              <div className="p-5 rounded-xl bg-secondary/10 border border-border/10 space-y-2">
                  <div className="flex items-center gap-2 text-muted-foreground/40">
                      <Zap className="w-3.5 h-3.5" />
                      <span className="app-text-technical">Protocol Architecture</span>
                  </div>
                  <p className="text-lg font-bold text-primary tracking-tight">
                      {server.type?.toUpperCase()} STREAM
                  </p>
              </div>
              <div className="p-5 rounded-xl bg-secondary/10 border border-border/10 space-y-2">
                  <div className="flex items-center gap-2 text-muted-foreground/40">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span className="app-text-technical">Security Clearance</span>
                  </div>
                  <p className="text-lg font-bold text-emerald-500 tracking-tight">
                      SECURE LINK
                  </p>
              </div>
          </div>

          {/* Configuration Parameters */}
          <div className="space-y-8">
            <div className="flex items-center justify-between border-b border-border/5 pb-4">
                <div className="flex items-center gap-3 text-primary/60">
                    <Shield className="w-4 h-4" />
                    <h4 className="app-text-technical">Access Parameters</h4>
                </div>
                <Button 
                    variant="ghost" 
                    size="sm" 
                    className={`h-9 px-4 rounded-xl app-text-metadata ${isEditing ? 'text-amber-500 hover:bg-amber-500/5' : 'text-primary hover:bg-primary/5'}`}
                    onClick={() => {
                        if (!isEditing) {
                            setForm({
                                name: server.name,
                                url: server.url,
                                type: server.type,
                                keywords: server.keywords,
                                context: server.context,
                                token: server.token
                            });
                        }
                        setIsEditing(!isEditing);
                    }}
                >
                    {isEditing ? 'Discard Changes' : 'Edit Unit Config'}
                </Button>
            </div>

            <div className="grid grid-cols-1 gap-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                        <Label className="app-text-metadata opacity-40">Endpoint URI</Label>
                        <div className="relative group">
                            <Input 
                                className="bg-secondary/10 border-border/10 h-12 rounded-xl app-text-technical pr-12 transition-all read-only:bg-transparent outline-none"
                                value={isEditing ? form.url : server.url}
                                readOnly={!isEditing}
                                onChange={(e) => setForm({...form, url: e.target.value})}
                            />
                            <Globe className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/30" />
                        </div>
                    </div>

                    <div className="space-y-3">
                        <Label className="app-text-metadata opacity-40">Access Token</Label>
                        <div className="relative group">
                            <Input 
                                type={showToken ? "text" : "password"}
                                className="bg-secondary/10 border-border/10 h-12 rounded-xl app-text-technical pr-12 transition-all read-only:bg-transparent outline-none"
                                value={isEditing ? form.token : (server.token || '****************')}
                                readOnly={!isEditing}
                                onChange={(e) => setForm({...form, token: e.target.value})}
                            />
                            <button 
                                onClick={() => setShowToken(!showToken)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground/30 hover:text-primary transition-colors"
                            >
                                {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                        </div>
                    </div>
                </div>

                {isEditing && (
                    <div className="grid grid-cols-2 gap-8 animate-in fade-in slide-in-from-top-2 duration-300">
                          <div className="space-y-3">
                             <Label className="app-text-metadata opacity-40">Display Name</Label>
                             <Input className="bg-secondary/10 border-border/10 app-text-label h-12 rounded-xl" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                         </div>
                         <div className="space-y-3">
                             <Label className="app-text-metadata opacity-40">Keywords</Label>
                             <Input className="bg-secondary/10 border-border/10 app-text-label h-12 rounded-xl" value={form.keywords} onChange={(e) => setForm({ ...form, keywords: e.target.value })} />
                         </div>
                    </div>
                )}
            </div>
          </div>

          {/* Operational Logic Block */}
          <div className="space-y-8">
            <div className="flex items-center gap-3 text-emerald-500/60 border-b border-border/5 pb-4">
                <FileText className="w-4 h-4" />
                <h4 className="app-text-technical">Operational Context & Limitations</h4>
            </div>
            
            <div className="space-y-3">
                {isEditing ? (
                    <textarea 
                        className="w-full bg-secondary/10 border border-border/10 min-h-[200px] py-6 px-6 rounded-xl app-text-technical leading-relaxed transition-all resize-none outline-none font-medium text-foreground/80 focus:ring-1 focus:ring-primary/20"
                        value={form.context}
                        onChange={(e) => setForm({...form, context: e.target.value})}
                        placeholder="Define operational boundaries and instructional logic..."
                    />
                ) : (
                    <div className="p-8 rounded-2xl bg-secondary/5 border border-border/10 min-h-[150px] shadow-inner">
                        <pre className="app-text-technical opacity-80 leading-relaxed whitespace-pre-wrap font-sans italic selection:bg-primary/20">
                            {server.context || "No specialized operational context has been established for this intelligence unit."}
                        </pre>
                    </div>
                )}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-10 py-8 border-t border-border/10 bg-secondary/30 flex items-center justify-between">
            <Button 
                variant="ghost" 
                className="text-rose-500/60 hover:text-rose-500 hover:bg-rose-500/5 h-12 px-8 rounded-xl transition-all app-text-metadata"
                onClick={() => onDelete(server.id)}
            >
                <Trash2 className="w-4 h-4 mr-3" /> Decommission Node
            </Button>
            
            <div className="flex items-center gap-4">
               {!isEditing && (
                  <Button 
                     variant="ghost"
                     className="text-muted-foreground hover:text-foreground h-12 px-8 rounded-xl transition-all app-text-metadata"
                     onClick={() => onOpenChange(false)}
                  >
                     Close Window
                  </Button>
               )}
               {isEditing && (
                    <Button 
                        className="bg-primary hover:bg-primary/90 text-primary-foreground h-12 px-10 rounded-xl shadow-lg shadow-primary/10 active:scale-95 transition-all app-text-metadata"
                        onClick={handleSave}
                    >
                        <Save className="w-4 h-4 mr-3" /> Commit Changes
                    </Button>
                )}
            </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ServerDetailModal;

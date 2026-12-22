import React, { useState } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "../ui/sheet";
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
  X
} from 'lucide-react';

const ServerDetailDrawer = ({ 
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
    <Sheet open={isOpen} onOpenChange={(open) => {
        onOpenChange(open);
        if (!open) setIsEditing(false);
    }}>
      <SheetContent className="sm:max-w-[480px] bg-card/95 backdrop-blur-xl border-l border-border/10 p-0 overflow-hidden flex flex-col shadow-2xl">
        <div className="px-8 py-8 border-b border-border/10 bg-secondary/20">
          <SheetHeader className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                    <Settings2 className="w-5 h-5" />
                </div>
                <Badge className="bg-emerald-500/10 text-emerald-500 border-none px-3 py-1 flex items-center gap-2 rounded-full text-[10px] font-semibold">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    ACTIVE
                </Badge>
            </div>
            <div>
                <SheetTitle className="text-2xl font-semibold tracking-tight text-foreground uppercase truncate">
                    {server.name}
                </SheetTitle>
                <SheetDescription className="text-muted-foreground/40 text-[10px] font-semibold tracking-wider uppercase mt-1">
                    System Intelligence Configuration
                </SheetDescription>
            </div>
          </SheetHeader>
        </div>

        <div className="flex-1 overflow-y-auto px-8 py-10 space-y-10 custom-scrollbar font-sans">
          {/* Status Block */}
          <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-secondary/10 border border-border/10 space-y-1">
                  <p className="text-[10px] font-semibold text-muted-foreground/30 uppercase tracking-wider">Protocol</p>
                  <p className="text-[11px] font-semibold text-primary flex items-center gap-2">
                      <Zap className="w-3.5 h-3.5" /> {server.type?.toUpperCase()}
                  </p>
              </div>
              <div className="p-4 rounded-xl bg-secondary/10 border border-border/10 space-y-1">
                  <p className="text-[10px] font-semibold text-muted-foreground/30 uppercase tracking-wider">Health Status</p>
                  <p className="text-[11px] font-semibold text-emerald-500 flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5" /> OPTIMAL
                  </p>
              </div>
          </div>

          {/* Configuration Parameters */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h4 className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/40">Operational Parameters</h4>
                <Button 
                    variant="ghost" 
                    size="sm" 
                    className={`h-8 rounded-lg text-[10px] font-semibold uppercase tracking-wider ${isEditing ? 'text-amber-500 hover:bg-amber-500/5' : 'text-primary hover:bg-primary/5'}`}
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
                    {isEditing ? 'Discard' : 'Edit Configuration'}
                </Button>
            </div>

            <div className="space-y-6">
                <div className="space-y-3">
                    <Label className="text-[10px] font-semibold uppercase text-muted-foreground/40 tracking-wider">Endpoint URI</Label>
                    <div className="relative group">
                        <Input 
                            className="bg-secondary/10 border-border/10 h-11 rounded-xl text-[11px] font-mono pr-12 transition-all read-only:opacity-60 outline-none"
                            value={isEditing ? form.url : server.url}
                            readOnly={!isEditing}
                            onChange={(e) => setForm({...form, url: e.target.value})}
                        />
                        <Globe className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/20" />
                    </div>
                </div>

                <div className="space-y-3">
                    <Label className="text-[10px] font-semibold uppercase text-muted-foreground/40 tracking-wider">Access Token</Label>
                    <div className="relative group">
                        <Input 
                            type={showToken ? "text" : "password"}
                            className="bg-secondary/10 border-border/10 h-11 rounded-xl text-[11px] font-mono pr-12 transition-all read-only:opacity-60 outline-none"
                            value={isEditing ? form.token : (server.token || '****************')}
                            readOnly={!isEditing}
                            onChange={(e) => setForm({...form, token: e.target.value})}
                        />
                        <button 
                            onClick={() => setShowToken(!showToken)}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground/20 hover:text-primary transition-colors"
                        >
                            {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                    </div>
                </div>

                {isEditing && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-top-1 duration-300">
                         <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-[10px] uppercase font-semibold tracking-wider text-muted-foreground/40">Unit Name</Label>
                                <Input className="bg-secondary/10 border-border/10 text-xs h-10 rounded-xl" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-[10px] uppercase font-semibold tracking-wider text-muted-foreground/40">Keywords</Label>
                                <Input className="bg-secondary/10 border-border/10 text-xs h-10 rounded-xl" value={form.keywords} onChange={(e) => setForm({ ...form, keywords: e.target.value })} />
                            </div>
                        </div>
                    </div>
                )}
            </div>
          </div>

          {/* Operational Logic Block */}
          <div className="space-y-6">
            <div className="flex items-center gap-2 text-emerald-500/40">
                <FileText className="w-4 h-4" />
                <h4 className="text-[10px] font-semibold uppercase tracking-wider">Operational Context</h4>
            </div>
            
            <div className="space-y-3">
                {isEditing ? (
                    <textarea 
                        className="w-full bg-secondary/10 border border-border/10 min-h-[200px] py-4 px-5 rounded-xl text-[11px] leading-relaxed transition-all resize-none outline-none font-medium"
                        value={form.context}
                        onChange={(e) => setForm({...form, context: e.target.value})}
                        placeholder="Define operational context..."
                    />
                ) : (
                    <div className="p-6 rounded-2xl bg-secondary/5 border border-border/10 min-h-[150px]">
                        <pre className="text-[11px] leading-relaxed text-muted-foreground/60 whitespace-pre-wrap font-sans italic selection:bg-primary/20">
                            {server.context || "No operational context established."}
                        </pre>
                    </div>
                )}
            </div>
          </div>
        </div>

        <div className="px-8 py-8 border-t border-border/10 bg-secondary/20 flex items-center justify-between">
            <Button 
                variant="ghost" 
                className="text-rose-500/40 hover:text-rose-500 hover:bg-rose-500/5 font-semibold text-[10px] uppercase tracking-wider h-12 rounded-xl"
                onClick={() => onDelete(server.id)}
            >
                <Trash2 className="w-4 h-4 mr-2" /> Decommission
            </Button>
            
            {isEditing && (
                <Button 
                    className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold h-12 px-8 rounded-xl shadow-lg shadow-primary/10 active:scale-95 transition-all text-[10px] uppercase tracking-wider"
                    onClick={handleSave}
                >
                    <Save className="w-4 h-4 mr-3" /> Save Changes
                </Button>
            )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default ServerDetailDrawer;

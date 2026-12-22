import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  RefreshCw, 
  Search, 
  Shield, 
  AlertCircle,
  Cpu,
  Server,
  Activity,
  Terminal,
  ChevronRight
} from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import mcpService from './mcpService';
import { useAuth } from '../../context/AuthContext';

// Refactored Sub-components
import MCPServerCard from './MCPServerCard';
import AddServerModal from './AddServerModal';
import ServerDetailModal from './ServerDetailModal';

const MCPEndpointsManager = ({ showNotification }) => {
    const { user } = useAuth();
    const isSuperadmin = user?.role === 'SUPERADMIN';
    
    const [servers, setServers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    
    // Dialog States
    const [showAddModal, setShowAddModal] = useState(false);
    const [selectedServer, setSelectedServer] = useState(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    
    // Shared Form State
    const [form, setForm] = useState({
        name: '',
        url: '',
        type: 'sse',
        keywords: '',
        context: '',
        token: ''
    });

    const fetchServers = async () => {
        setLoading(true);
        try {
            const data = await mcpService.getServers();
            const serverList = Array.isArray(data) ? data : (data?.servers || []);
            setServers(serverList);
        } catch (error) {
            showNotification(error.message || 'Brain synchronization failed', 'error');
            setServers([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchServers();
    }, []);

    const handleAddServer = async () => {
        if (!form.name || !form.url) {
            showNotification('Name and URL are required', 'warning');
            return;
        }

        try {
            await mcpService.addServer(form);
            showNotification('Intelligence unit mounted successfully', 'success');
            setShowAddModal(false);
            resetForm();
            fetchServers();
        } catch (error) {
            showNotification(error.message || 'Provisioning failed', 'error');
        }
    };

    const handleUpdateServer = async (serverId) => {
        try {
            const updateData = { ...form };
            if (!updateData.token) delete updateData.token;

            await mcpService.updateServer(serverId, updateData);
            showNotification('Intelligence config updated', 'success');
            setIsDetailModalOpen(false);
            fetchServers();
        } catch (error) {
            showNotification(error.message || 'Update rejected', 'error');
        }
    };

    const handleDeleteServer = async (serverId) => {
        if (!window.confirm('Decommission this intelligence connection?')) return;
        try {
            await mcpService.deleteServer(serverId);
            showNotification('Connection terminated', 'success');
            setIsDetailModalOpen(false);
            fetchServers();
        } catch (error) {
            showNotification(error.message || 'Termination failed', 'error');
        }
    };

    const resetForm = () => {
        setForm({ name: '', url: '', type: 'sse', keywords: '', context: '', token: '' });
    };

    const handleSelectServer = (server) => {
        setSelectedServer(server);
        setForm({
            name: server.name || '',
            url: server.url || '',
            type: server.type || 'sse',
            keywords: server.keywords || '',
            context: server.context || '',
            token: server.token || ''
        });
        setIsDetailModalOpen(true);
    };

    const filteredServers = servers.filter(s =>
        (s.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.url || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (!isSuperadmin) {
        return (
            <div className="flex flex-col h-full items-center justify-center py-24 text-center">
                <Shield className="w-16 h-16 text-red-500/40 mb-6" />
                <h3 className="text-2xl font-bold text-foreground mb-3 tracking-tight">Access Restricted</h3>
                <p className="app-text-metadata max-w-xs text-center">
                    Administrative Level Clearance Required
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-background overflow-hidden font-sans">
            
            {/* Standard System Header - Matching TaskMonitor */}
            <div className="px-8 py-5 border-b border-border/10 bg-card/80 backdrop-blur-xl shadow-sm relative z-20">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-5">
                        <div className="p-3 rounded-xl bg-primary/10 shadow-inner flex items-center justify-center">
                            <Cpu className="w-4 h-4 text-primary animate-pulse" />
                        </div>
                        <div>
                            <div className="flex items-center gap-3 mb-1">
                                <Badge className="px-2.5 py-0.5 rounded-full app-text-technical bg-primary text-primary-foreground border-none">
                                    INFRASTRUCTURE
                                </Badge>
                                <span className="app-text-metadata opacity-60">Cluster Ops</span>
                            </div>
                            <h3 className="text-xl font-bold text-foreground tracking-tight leading-none truncate">
                                MCP Endpoints Manager
                            </h3>
                        </div>
                    </div>

                    <div className="flex bg-secondary/40 p-1.5 rounded-xl border border-border/10 shadow-inner">
                        <div className="flex items-center gap-2 px-6 py-2 rounded-lg app-text-metadata bg-card text-primary shadow-sm border border-border/10">
                            <Server className="w-3.5 h-3.5" />
                            Active Nodes
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={fetchServers}
                            className="h-10 px-5 rounded-xl border-border/30 text-muted-foreground hover:text-foreground app-text-metadata transition-all"
                        >
                            <RefreshCw className={`w-3.5 h-3.5 mr-2.5 ${loading ? 'animate-spin' : 'opacity-60'}`} />
                            Sync
                        </Button>
                        <Button 
                            onClick={() => { resetForm(); setShowAddModal(true); }} 
                            className="h-10 px-6 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 app-text-metadata shadow-sm active:scale-95 transition-all font-bold"
                        >
                            <Plus className="w-4 h-4 mr-2.5" /> Mount Unit
                        </Button>
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-hidden relative">
                <div className="h-full w-full overflow-y-auto custom-scrollbar">
                    <div className="p-8 max-w-[1400px] mx-auto space-y-12 animate-in fade-in duration-700">
                        
                        {/* Tactical Search & Monitoring Stats */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                            <div className="md:col-span-3 bg-card/60 backdrop-blur-sm rounded-2xl p-8 border border-border/10 flex items-center gap-6 shadow-sm group">
                                <div className="flex-1 relative">
                                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-muted-foreground/30 group-focus-within:text-primary transition-colors" />
                                    <Input
                                        className="pl-14 bg-secondary/10 border-border/10 hover:border-primary/20 transition-all rounded-xl focus:ring-1 focus:ring-primary/20 app-text-label h-12 font-medium placeholder:text-muted-foreground/40"
                                        placeholder="Identify specific intelligence node..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                    />
                                </div>
                            </div>
                            
                            <div className="bg-card/60 backdrop-blur-sm rounded-2xl p-8 border border-border/10 flex flex-col items-center justify-center shadow-sm">
                                <span className="text-[10px] font-bold text-muted-foreground/50 uppercase tracking-[0.2em] mb-2">Total Capacity</span>
                                <span className="text-3xl font-black text-primary tracking-tighter">{servers.length} Nodes</span>
                            </div>
                        </div>

                        {/* Node Architecture Grid */}
                        <motion.div 
                            layout
                            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-10 pb-20"
                        >
                            <AnimatePresence mode='popLayout'>
                                {filteredServers.map((server) => (
                                    <motion.div
                                        key={server.id}
                                        layout
                                        initial={{ opacity: 0, y: 15 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        transition={{ duration: 0.4, ease: "easeOut" }}
                                    >
                                        <MCPServerCard 
                                            server={server} 
                                            onSelect={handleSelectServer} 
                                        />
                                    </motion.div>
                                ))}
                            </AnimatePresence>

                            {filteredServers.length === 0 && !loading && (
                                <motion.div 
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="col-span-full py-48 text-center border-2 border-dashed border-border/20 rounded-[40px] bg-secondary/5 backdrop-blur-sm"
                                >
                                    <Activity className="w-16 h-16 mx-auto text-muted-foreground/10 mb-8" />
                                    <h3 className="text-2xl font-bold text-muted-foreground/50 uppercase tracking-[0.3em]">Intelligence Void</h3>
                                    <p className="app-text-label opacity-30 mt-3 mb-12">No active nodes detected in the current sector.</p>
                                    <Button 
                                        onClick={() => setShowAddModal(true)} 
                                        variant="outline" 
                                        className="bg-secondary/10 border-border/20 text-muted-foreground hover:text-foreground h-14 px-12 rounded-2xl transition-all app-text-metadata"
                                    >
                                        Establish Link
                                    </Button>
                                </motion.div>
                            )}
                        </motion.div>
                    </div>
                </div>
            </div>

            {/* Modals */}
            <AddServerModal 
                isOpen={showAddModal}
                onOpenChange={setShowAddModal}
                form={form}
                setForm={setForm}
                onSave={handleAddServer}
                loading={loading}
            />

            <ServerDetailModal 
                server={selectedServer}
                isOpen={isDetailModalOpen}
                onOpenChange={setIsDetailModalOpen}
                onSave={handleUpdateServer}
                onDelete={handleDeleteServer}
                form={form}
                setForm={setForm}
            />
        </div>
    );
};

export default MCPEndpointsManager;

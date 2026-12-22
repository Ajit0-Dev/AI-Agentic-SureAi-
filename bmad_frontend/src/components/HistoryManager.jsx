import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { ScrollArea } from './ui/scroll-area';
import { Badge } from './ui/badge';
import {
    Clock,
    Search,
    MessageCircle,
    ChevronRight,
    Loader2,
    RefreshCw,
    Calendar,
    Trash2,
    ExternalLink,
    FileText,
    ChevronDown,
    ChevronUp,
    CheckCircle2,
    XCircle,
    Activity,
    Edit2,
    Check,
    X,
    MoreVertical,
    PlayCircle,
    ArrowRight
} from 'lucide-react';
import { API_BASE_URL } from '../config/environment';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

const HistoryItem = ({ chat, onSelectChat, onDeleteChat, onRenameChat, onResumeTask, formatDate, isActive, isLast }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [files, setFiles] = useState([]);
    const [loadingFiles, setLoadingFiles] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editTitle, setEditTitle] = useState(chat.title || '');

    const taskId = chat.metadata?.task_id;
    const status = chat.metadata?.status || 'unknown';
    const lastMessage = chat.last_message || chat.metadata?.last_prompt;
    const { getAuthHeader } = useAuth();

    const fetchFiles = async (e) => {
        e.stopPropagation();
        if (isExpanded) {
            setIsExpanded(false);
            return;
        }

        setIsExpanded(true);
        if (files.length > 0 || !taskId) return;

        try {
            setLoadingFiles(true);
            const response = await fetch(`${API_BASE_URL}/tasks/${taskId}/files-summary`, {
                headers: { ...getAuthHeader() }
            });
            if (response.ok) {
                const data = await response.json();
                setFiles(data.files || []);
            }
        } catch (error) {
            console.error('Error fetching files summary:', error);
        } finally {
            setLoadingFiles(false);
        }
    };

    const handleRename = (e) => {
        e.stopPropagation();
        if (editTitle.trim() && editTitle !== chat.title) {
            onRenameChat(chat.chat_id, editTitle);
        }
        setIsEditing(false);
    };

    const handleDelete = (e) => {
        e.stopPropagation();
        if (window.confirm('Are you sure you want to delete this conversation?')) {
            onDeleteChat(chat.chat_id);
        }
    };

    const handleResume = (e) => {
        e.stopPropagation();
        if (onResumeTask && taskId) {
            onResumeTask(taskId);
        }
    };

    const getStatusStyles = () => {
        switch (status) {
            case 'completed': return 'bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.4)]';
            case 'failed': return 'bg-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.4)]';
            case 'in_progress': return 'bg-blue-500 animate-pulse shadow-[0_0_15px_rgba(59,130,246,0.6)]';
            default: return 'bg-white/20 shadow-none';
        }
    };

    return (
        <div className="relative pl-10 pb-10 group/item">
            {/* Timeline Vertical Trace — Precision Engineered */}
            {!isLast && (
                <div className="absolute left-[13px] top-[28px] bottom-0 w-[2px] bg-gradient-to-b from-primary/20 via-primary/5 to-transparent" />
            )}
            
            {/* Luminous Node (Status Indicator) */}
            <div className={`absolute left-0 top-1.5 w-7 h-7 rounded-full border border-border/40 bg-background z-10 flex items-center justify-center transition-all duration-500 ${isActive ? 'ring-2 ring-primary/20 scale-110 shadow-[0_0_20px_rgba(var(--primary),0.15)]' : 'group-hover/item:border-border/60'}`}>
                <div className={`w-2.5 h-2.5 rounded-full ${getStatusStyles()} transition-all duration-500`} />
            </div>

            <motion.div
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`relative rounded-[28px] border transition-all duration-500 overflow-hidden cursor-pointer backdrop-blur-sm ${isActive
                    ? 'bg-primary/5 border-primary/20 shadow-2xl shadow-primary/5'
                    : 'bg-secondary/10 dark:bg-black/10 border-border/40 hover:border-blue-500/20 hover:bg-secondary/20 dark:hover:bg-black/20'
                    }`}
                onClick={() => !isEditing && onSelectChat(chat.chat_id, taskId)}
            >
                <div className="p-5">
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                            {/* Header Info — Inter for metadata */}
                             <div className="flex items-center gap-3 mb-3">
                                <span className="app-text-metadata opacity-60">
                                    {formatDate(chat.updated_at)}
                                </span>
                                {status === 'failed' && (
                                    <Badge variant="outline" className="bg-rose-500/5 border-rose-500/20 text-rose-400 app-text-technical h-5 px-2.5 rounded-full">
                                     Failed
                                 </Badge>
                                )}
                            </div>

                            {/* Title — Outfit for Prestige */}
                            {isEditing ? (
                                <div className="flex items-center gap-2 mb-3" onClick={e => e.stopPropagation()}>
                                    <Input
                                        autoFocus
                                        value={editTitle}
                                        onChange={e => setEditTitle(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && handleRename(e)}
                                        className="h-10 text-sm bg-black/40 border-white/10 rounded-2xl focus:ring-primary/40 font-medium"
                                    />
                                    <Button size="icon" variant="ghost" className="h-10 w-10 rounded-2xl text-emerald-500 hover:bg-emerald-500/10" onClick={handleRename}>
                                        <Check className="w-4 h-4" />
                                    </Button>
                                </div>
                            ) : (
                                <h3 className={`text-lg font-bold tracking-tight mb-2 truncate ${isActive ? 'text-primary' : 'text-foreground/90'}`}>
                                    {chat.title || 'Untitled Session'}
                                </h3>
                            )}

                            {/* Prompt Preview — Inter for readability */}
                            {lastMessage && (
                                <p className="text-sm leading-relaxed text-foreground/60 line-clamp-2 mb-4 font-medium max-w-2xl">
                                    {lastMessage}
                                </p>
                            )}

                            {/* Action */}
                            <div className="flex items-center gap-5">
                                 <div className="flex items-center gap-2 text-muted-foreground/40 hover:text-foreground transition-colors">
                                     <MessageCircle className="w-3.5 h-3.5" />
                                     <span className="app-text-metadata">{chat.message_count || 0}</span>
                                 </div>
                                {taskId && (
                                     <button 
                                         onClick={fetchFiles}
                                         className="flex items-center gap-2 text-muted-foreground/40 hover:text-blue-500 transition-colors"
                                     >
                                         <FileText className="w-3.5 h-3.5" />
                                         <span className="app-text-metadata">Files</span>
                                     </button>
                                )}
                            </div>
                        </div>

                        {/* Right Actions */}
                        <div className="flex flex-col gap-2 items-end">
                            <div className="flex items-center gap-1 opacity-0 group-hover/item:opacity-100 transition-all duration-300 transform translate-x-2 group-hover/item:translate-x-0">
                                {!isEditing && (
                                    <>
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            className="h-8 w-8 rounded-full hover:bg-white/5 opacity-40 hover:opacity-100"
                                            onClick={(e) => { e.stopPropagation(); setIsEditing(true); }}
                                        >
                                            <Edit2 className="w-3.5 h-3.5" />
                                        </Button>
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            className="h-8 w-8 rounded-full hover:bg-rose-500/10 hover:text-rose-500 opacity-40 hover:opacity-100"
                                            onClick={handleDelete}
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </Button>
                                    </>
                                )}
                            </div>
                            
                            {status === 'failed' && (
                                 <Button
                                     size="sm"
                                     onClick={handleResume}
                                     className="rounded-full bg-primary/10 hover:bg-primary text-primary hover:text-background transition-all duration-500 app-text-metadata px-5 h-9 mt-4 shadow-2xl shadow-primary/10 group/resume"
                                 >
                                    <PlayCircle className="w-3.5 h-3.5 mr-2 group-hover/resume:scale-110 transition-transform" />
                                    Resume Task
                                </Button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Artifact Summary Dropdown */}
                <AnimatePresence>
                    {isExpanded && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="bg-black/20 border-t border-white/5"
                        >
                            <div className="p-5">
                                 <div className="flex items-center justify-between mb-3">
                                     <h4 className="app-text-technical opacity-20">
                                         Output Files
                                     </h4>
                                     <div className="flex items-center gap-2">
                                         <div className={`w-1.5 h-1.5 rounded-full ${status === 'completed' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                         <span className="app-text-technical opacity-40">{status}</span>
                                     </div>
                                 </div>

                                 {loadingFiles ? (
                                     <div className="flex items-center gap-3 py-4 opacity-30">
                                         <Loader2 className="w-4 h-4 animate-spin" />
                                         <span className="app-text-technical">Loading files...</span>
                                     </div>
                                 ) : files.length > 0 ? (
                                    <div className="grid grid-cols-1 gap-2">
                                        {files.slice(0, 4).map((file, i) => (
                                            <div key={i} className="flex items-center justify-between p-2.5 rounded-2xl bg-white/[0.03] border border-white/5 group/file hover:bg-white/5 transition-all">
                                                <div className="flex items-center gap-3 overflow-hidden">
                                                     <div className="p-1.5 rounded-lg bg-white/5 text-white/40">
                                                         <FileText className="w-3 h-3" />
                                                     </div>
                                                     <span className="app-text-technical opacity-60 truncate font-mono">{file.name}</span>
                                                 </div>
                                                <ArrowRight className="w-3 h-3 text-white/20 opacity-0 group-hover/file:opacity-100 group-hover/file:translate-x-1 transition-all" />
                                            </div>
                                        ))}
                                         {files.length > 4 && (
                                             <div className="text-center pt-3">
                                                 <span className="app-text-technical opacity-10">+ {files.length - 4} more files</span>
                                             </div>
                                         )}
                                    </div>
                                 ) : (
                                     <div className="py-6 text-center opacity-20 app-text-metadata">No output files found for this session.</div>
                                 )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>
    );
};

const HistoryManager = ({ onSelectChat, currentChatId, showNotification, onResumeTask }) => {
    const [chats, setChats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [refreshing, setRefreshing] = useState(false);
    const { getAuthHeader } = useAuth();

    const fetchChats = async () => {
        try {
            setRefreshing(true);
            const response = await fetch(`${API_BASE_URL}/ai/chats`, {
                headers: { ...getAuthHeader() }
            });
            if (response.ok) {
                const data = await response.json();
                setChats(data.chats || []);
            }
        } catch (error) {
            console.error('Error fetching chats:', error);
            showNotification('Failed to load history', 'error');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const onDeleteChat = async (chatId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/ai/chat/${chatId}`, { 
                method: 'DELETE',
                headers: { ...getAuthHeader() }
            });
            if (response.ok) {
                setChats(prev => prev.filter(c => c.chat_id !== chatId));
                showNotification('Session deleted', 'success');
            }
        } catch (error) {
            showNotification('Delete failed', 'error');
        }
    };

    const onRenameChat = async (chatId, title) => {
        try {
            const response = await fetch(`${API_BASE_URL}/ai/chat/${chatId}`, {
                method: 'PATCH',
                headers: { 
                    'Content-Type': 'application/json',
                    ...getAuthHeader()
                },
                body: JSON.stringify({ title })
            });
            if (response.ok) {
                setChats(prev => prev.map(c => c.chat_id === chatId ? { ...c, title } : c));
                showNotification('Session renamed', 'success');
            }
        } catch (error) {
            showNotification('Rename failed', 'error');
        }
    };

    useEffect(() => {
        fetchChats();
    }, []);

    const groupedChats = useMemo(() => {
        const filtered = chats.filter(chat =>
            chat.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            chat.chat_id?.toLowerCase().includes(searchTerm.toLowerCase())
        );

        const groups = {
            'Today': [],
            'Yesterday': [],
            'This Week': [],
            'Older': []
        };

        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const yesterday = today - (24 * 60 * 60 * 1000);
        const sevenDaysAgo = today - (7 * 24 * 60 * 60 * 1000);

        filtered.forEach(chat => {
            const ut = chat.updated_at * 1000;
            if (ut >= today) groups['Today'].push(chat);
            else if (ut >= yesterday) groups['Yesterday'].push(chat);
            else if (ut >= sevenDaysAgo) groups['This Week'].push(chat);
            else groups['Older'].push(chat);
        });

        return Object.fromEntries(Object.entries(groups).filter(([_, items]) => items.length > 0));
    }, [chats, searchTerm]);

    const formatDate = (timestamp) => {
        if (!timestamp) return 'Unknown';
        const date = new Date(timestamp * 1000);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-full space-y-6">
                <div className="relative">
                    <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full scale-150 animate-pulse" />
                    <Loader2 className="w-10 h-10 animate-spin text-primary relative z-10" />
                </div>
                <div className="text-center space-y-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider opacity-40 animate-pulse text-primary">Loading history</p>
                    <p className="text-[8px] font-medium uppercase tracking-wider opacity-20">Fetching sessions...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col pt-8 bg-transparent">
            {/* Chronicle Header — Elite Typography */}
            <div className="px-8 mb-12">
                <div className="flex items-end justify-between mb-10">
                    <div className="flex items-center gap-6">
                        <div className="w-16 h-16 rounded-[24px] bg-primary/5 border border-border/40 flex items-center justify-center shadow-inner">
                            <Clock className="w-8 h-8 text-primary" />
                        </div>
                         <div>
                             <h2 className="text-4xl font-bold text-foreground tracking-tighter uppercase leading-none mb-2">History</h2>
                             <div className="flex items-center gap-2">
                                 <span className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                                 <p className="app-text-metadata opacity-40">Past sessions</p>
                             </div>
                         </div>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={fetchChats}
                        className={`h-14 w-14 rounded-3xl bg-secondary/5 border border-border/40 hover:bg-secondary/10 text-muted-foreground/40 hover:text-foreground transition-all overflow-hidden relative group ${refreshing ? 'animate-spin' : ''}`}
                    >
                        <RefreshCw className="w-5 h-5 relative z-10" />
                        <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </Button>
                </div>

                <div className="relative group max-w-2xl">
                    <div className="absolute inset-0 bg-primary/5 blur-2xl rounded-3xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-700" />
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 group-focus-within:text-primary transition-all duration-500 group-focus-within:scale-110" />
                    <input
                        placeholder="Search by title or ID..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full h-14 pl-14 pr-6 rounded-[24px] bg-secondary/5 dark:bg-black/20 border border-border/40 text-sm text-foreground focus:outline-none focus:border-blue-500/30 focus:bg-secondary/10 transition-all duration-500 shadow-inner backdrop-blur-sm placeholder:text-muted-foreground/30"
                    />
                </div>
            </div>

            {/* Scrollable Timeline */}
            <ScrollArea className="flex-1 px-8">
                <div className="space-y-12 pb-32">
                    <AnimatePresence mode="popLayout">
                        {Object.entries(groupedChats).length > 0 ? (
                            Object.entries(groupedChats).map(([group, items]) => (
                                <div key={group} className="relative">
                                    <div className="sticky top-0 z-30 mb-10 pt-2">
                                        <div className="bg-background/80 backdrop-blur-3xl border border-primary/10 rounded-2xl px-5 py-2.5 w-fit shadow-xl shadow-black/40">
                                            <h3 className="text-[10px] font-bold text-primary uppercase tracking-widest leading-none">
                                                {group}
                                            </h3>
                                        </div>
                                    </div>
                                    <div className="space-y-4">
                                        {items.map((chat, idx) => (
                                            <HistoryItem
                                                key={chat.chat_id}
                                                chat={chat}
                                                onSelectChat={onSelectChat}
                                                onDeleteChat={onDeleteChat}
                                                onRenameChat={onRenameChat}
                                                onResumeTask={onResumeTask}
                                                formatDate={formatDate}
                                                isActive={chat.chat_id === currentChatId}
                                                isLast={idx === items.length - 1}
                                            />
                                        ))}
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="flex flex-col items-center justify-center py-32 text-center">
                                <div className="p-8 rounded-[40px] bg-white/[0.02] border border-white/5 mb-6">
                                    <MessageCircle className="w-10 h-10 text-white/5" />
                                </div>
                                <h3 className="text-xs font-semibold uppercase tracking-wider text-white/20">No results</h3>
                                <p className="text-[10px] text-white/10 mt-2 max-w-[180px] mx-auto font-medium">No sessions found matching your search.</p>
                            </div>
                        )}
                    </AnimatePresence>
                </div>
            </ScrollArea>
        </div>
    );
};

export default HistoryManager;

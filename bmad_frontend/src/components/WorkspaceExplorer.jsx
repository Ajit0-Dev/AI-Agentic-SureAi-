import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { API_BASE_URL } from '../config/environment';
import { useAuth } from '../context/AuthContext';
import {
    FolderOpen,
    FileText,
    ChevronDown,
    ChevronRight,
    X,
    Loader2,
    FolderArchive,
    FileCode,
    FileJson,
    FileImage,
    File,
    RefreshCw,
    Eye,
    Copy,
} from 'lucide-react';

const FILE_ICONS = {
    js: { icon: FileCode, color: 'text-yellow-400' },
    jsx: { icon: FileCode, color: 'text-cyan-400' },
    ts: { icon: FileCode, color: 'text-blue-400' },
    tsx: { icon: FileCode, color: 'text-blue-300' },
    py: { icon: FileCode, color: 'text-green-400' },
    html: { icon: FileCode, color: 'text-orange-400' },
    css: { icon: FileCode, color: 'text-purple-400' },
    json: { icon: FileJson, color: 'text-yellow-300' },
    md: { icon: FileText, color: 'text-gray-300' },
    txt: { icon: FileText, color: 'text-gray-400' },
    png: { icon: FileImage, color: 'text-pink-400' },
    jpg: { icon: FileImage, color: 'text-pink-400' },
    svg: { icon: FileImage, color: 'text-pink-300' },
};

function getFileIcon(fileName) {
    const ext = (fileName || '').split('.').pop().toLowerCase();
    return FILE_ICONS[ext] || { icon: File, color: 'text-gray-400' };
}

function formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function timeAgo(isoString) {
    if (!isoString) return '';
    const diff = Date.now() - new Date(isoString).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
}

const WorkspaceExplorer = ({ taskId }) => {
    const { getAuthHeader } = useAuth();
    const [isOpen, setIsOpen] = useState(false);
    const [activeTab, setActiveTab] = useState('all'); // 'all' | 'task'
    const [folders, setFolders] = useState([]);
    const [taskFiles, setTaskFiles] = useState([]);
    const [taskProjectFolder, setTaskProjectFolder] = useState(null);
    const [expandedFolder, setExpandedFolder] = useState(null);
    const [folderFiles, setFolderFiles] = useState({});
    const [loadingFolders, setLoadingFolders] = useState(false);
    const [loadingTask, setLoadingTask] = useState(false);
    const [loadingExpand, setLoadingExpand] = useState(null);
    const [previewFile, setPreviewFile] = useState(null); // { folder, path, content, loading }
    const [showPreview, setShowPreview] = useState(false);
    const [copyingFile, setCopyingFile] = useState(null); // path of file being copied

    // Fetch all workspace folders
    const fetchFolders = useCallback(async () => {
        setLoadingFolders(true);
        try {
            const res = await fetch(`${API_BASE_URL}/workspace/folders`, {
                headers: { ...getAuthHeader() }
            });
            if (res.ok) {
                const data = await res.json();
                setFolders(data.folders || []);
            }
        } catch (e) {
            console.error('Failed to fetch workspace folders:', e);
        } finally {
            setLoadingFolders(false);
        }
    }, []);

    // Fetch current task files
    const fetchTaskFiles = useCallback(async () => {
        if (!taskId) return;
        setLoadingTask(true);
        try {
            const res = await fetch(`${API_BASE_URL}/tasks/${taskId}/workspace-files`, {
                headers: { ...getAuthHeader() }
            });
            if (res.ok) {
                const data = await res.json();
                setTaskFiles(data.files || []);
                setTaskProjectFolder(data.project_folder || null);
            }
        } catch (e) {
            console.error('Failed to fetch task workspace files:', e);
        } finally {
            setLoadingTask(false);
        }
    }, [taskId]);

    // Fetch files inside a specific folder
    const fetchFolderFiles = async (folderName) => {
        setLoadingExpand(folderName);
        try {
            const res = await fetch(`${API_BASE_URL}/workspace/folders/${encodeURIComponent(folderName)}/files?recursive=1`, {
                headers: { ...getAuthHeader() }
            });
            if (res.ok) {
                const data = await res.json();
                setFolderFiles((prev) => ({ ...prev, [folderName]: data.files || [] }));
            }
        } catch (e) {
            console.error('Failed to fetch folder files:', e);
        } finally {
            setLoadingExpand(null);
        }
    };

    // Load data when panel opens
    useEffect(() => {
        if (isOpen) {
            if (activeTab === 'all') fetchFolders();
            else fetchTaskFiles();
        }
    }, [isOpen, activeTab, fetchFolders, fetchTaskFiles]);

    const toggleFolder = (folderName) => {
        if (expandedFolder === folderName) {
            setExpandedFolder(null);
        } else {
            setExpandedFolder(folderName);
            if (!folderFiles[folderName]) {
                fetchFolderFiles(folderName);
            }
        }
    };

    const handleRefresh = () => {
        if (activeTab === 'all') fetchFolders();
        else fetchTaskFiles();
    };

    const handleCopy = async (folderName, filePath) => {
        setCopyingFile(filePath);
        try {
            const res = await fetch(`${API_BASE_URL}/workspace/folders/${encodeURIComponent(folderName)}/files/read?path=${encodeURIComponent(filePath)}`, {
                headers: { ...getAuthHeader() }
            });
            if (res.ok) {
                const data = await res.json();
                await navigator.clipboard.writeText(data.content);
                // Temporary status update handled by state
                setTimeout(() => setCopyingFile(null), 2000);
            }
        } catch (e) {
            console.error('Failed to copy file:', e);
            setCopyingFile(null);
        }
    };

    const handlePreview = async (folderName, filePath) => {
        setPreviewFile({ folder: folderName, path: filePath, loading: true });
        setShowPreview(true);
        try {
            const res = await fetch(`${API_BASE_URL}/workspace/folders/${encodeURIComponent(folderName)}/files/read?path=${encodeURIComponent(filePath)}`, {
                headers: { ...getAuthHeader() }
            });
            if (res.ok) {
                const data = await res.json();
                setPreviewFile({
                    folder: folderName,
                    path: filePath,
                    content: data.content,
                    truncated: data.truncated,
                    size: data.size_bytes,
                    loading: false
                });
            } else {
                setPreviewFile(prev => ({ ...prev, loading: false, error: 'Failed to load content' }));
            }
        } catch (e) {
            console.error('Failed to preview file:', e);
            setPreviewFile(prev => ({ ...prev, loading: false, error: 'Network error task' }));
        }
    };

    return (
        <div className="relative mt-6">
            {/* Animated FAB Button — Workspace Access */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="group relative w-full overflow-hidden rounded-2xl border transition-all duration-700 ease-out shadow-sm"
                style={{
                    borderColor: isOpen ? 'var(--primary-20)' : 'var(--border-40)',
                    background: isOpen
                        ? 'var(--bg-background-soft)'
                        : 'var(--bg-card)',
                }}
            >
                {/* Visual Signal Element */}
                <div
                    className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-1000"
                    style={{
                        background:
                            'linear-gradient(90deg, transparent, var(--primary-5), transparent)',
                        backgroundSize: '200% 100%',
                        animation: 'shimmer 4s ease-in-out infinite',
                    }}
                />

                <div className="relative flex items-center justify-between px-5 py-4">
                    <div className="flex items-center space-x-4">
                        <div
                            className="relative flex items-center justify-center w-11 h-11 rounded-2xl shadow-inner border border-primary/10"
                            style={{
                                background: 'var(--bg-background-soft)',
                            }}
                        >
                            <FolderArchive className="w-5 h-5 text-primary" />
                            <div
                                className="absolute inset-0 rounded-2xl"
                                style={{
                                    border: '1px solid var(--primary-20)',
                                    animation: 'pulse 2.5s ease-in-out infinite',
                                }}
                            />
                        </div>
                        <div className="text-left space-y-0.5">
                            <div className="app-text-label">
                                Workspace
                            </div>
                            <div className="app-text-metadata opacity-40">
                                Browse project files and assets
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center space-x-3">
                        {folders.length > 0 && (
                            <Badge
                                variant="outline"
                                className="app-text-technical border-primary/20 bg-primary/5 text-primary"
                            >
                                {folders.length} PROJECTS
                            </Badge>
                        )}
                        <ChevronDown
                            className={`w-4 h-4 text-muted-foreground/30 transition-transform duration-500 ${isOpen ? 'rotate-180' : ''}`}
                        />
                    </div>
                </div>
            </button>

            {/* Explorer Panel — File Browser */}
            <div
                className="overflow-hidden transition-all duration-700 ease-in-out"
                style={{
                    maxHeight: isOpen ? '500px' : '0px',
                    opacity: isOpen ? 1 : 0,
                }}
            >
                <div
                    className="mt-4 rounded-[32px] border border-border/40 overflow-hidden bg-card/60 backdrop-blur-3xl shadow-2xl ring-1 ring-primary/5"
                >
                    {/* Tab Header */}
                    <div className="flex items-center justify-between border-b border-border/20 px-5 py-4 bg-background-soft/30">
                        <div className="flex gap-2">
                            <button
                                onClick={() => setActiveTab('all')}
                                className={`px-4 py-2 rounded-xl app-text-metadata font-bold transition-all duration-300 border ${activeTab === 'all'
                                    ? 'bg-primary text-primary-foreground border-primary/20 shadow-lg shadow-primary/10'
                                    : 'text-muted-foreground/40 hover:text-foreground hover:bg-secondary/40 border-transparent'
                                    }`}
                            >
                                <FolderOpen className="w-3.5 h-3.5 inline mr-2 -mt-0.5" />
                                All Projects
                            </button>
                            <button
                                onClick={() => setActiveTab('task')}
                                className={`px-4 py-2 rounded-xl app-text-metadata font-bold transition-all duration-300 border ${activeTab === 'task'
                                    ? 'bg-primary text-primary-foreground border-primary/20 shadow-lg shadow-primary/10'
                                    : 'text-muted-foreground/40 hover:text-foreground hover:bg-secondary/40 border-transparent'
                                    }`}
                            >
                                <FileText className="w-3.5 h-3.5 inline mr-2 -mt-0.5" />
                                Current Task
                            </button>
                        </div>
                        <div className="flex items-center space-x-2">
                            <button
                                onClick={handleRefresh}
                                className="p-2 rounded-xl text-muted-foreground/20 hover:text-primary hover:bg-primary/10 transition-all active:scale-90"
                                title="Refresh Signal"
                            >
                                <RefreshCw className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="p-2 rounded-xl text-muted-foreground/20 hover:text-red-500 hover:bg-red-500/10 transition-all active:scale-90"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Content Area */}
                    <div
                        className="overflow-y-auto custom-scrollbar p-3"
                        style={{ maxHeight: '380px' }}
                    >
                        {activeTab === 'all' ? (
                            /* ---- ALL PROJECTS TAB ---- */
                            <div className="space-y-2">
                                {loadingFolders ? (
                                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground/30 animate-pulse">
                                        <Loader2 className="w-8 h-8 animate-spin mb-4 opacity-50" />
                                        <p className="app-text-metadata">Scanning workspace...</p>
                                    </div>
                                ) : folders.length === 0 ? (
                                    <div className="text-center py-16 text-muted-foreground/40">
                                        <FolderOpen className="w-12 h-12 mx-auto mb-4 opacity-10" />
                                        <p className="app-text-technical opacity-30">No active project files identified</p>
                                    </div>
                                ) : (
                                    folders.map((folder) => (
                                        <div key={folder.name} className="group/folder">
                                            {/* Folder Row */}
                                            <button
                                                onClick={() => toggleFolder(folder.name)}
                                                className="w-full flex items-center justify-between px-4 py-3 rounded-2xl hover:bg-background-soft transition-all text-left group-hover/folder:shadow-sm"
                                            >
                                                <div className="flex items-center space-x-4 min-w-0">
                                                    <div className="w-8 h-8 rounded-xl bg-background-soft border border-border/40 flex items-center justify-center group-hover/folder:border-primary/40 transition-colors">
                                                        {expandedFolder === folder.name ? (
                                                            <ChevronDown className="w-4 h-4 text-primary flex-shrink-0" />
                                                        ) : (
                                                            <ChevronRight className="w-4 h-4 text-muted-foreground/30 flex-shrink-0" />
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="app-text-label truncate group-hover/folder:text-primary transition-colors">
                                                            {folder.name}
                                                        </div>
                                                        <div className="app-text-metadata opacity-40 mt-0.5">
                                                            Project Directory
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center space-x-4 flex-shrink-0 ml-4 opacity-0 group-hover/folder:opacity-100 transition-opacity">
                                                    <Badge
                                                        variant="outline"
                                                        className="app-text-technical border-border/40 opacity-50 rounded-lg"
                                                    >
                                                        {formatBytes(folder.total_size_bytes)}
                                                    </Badge>
                                                    <span className="app-text-metadata opacity-20">
                                                        {timeAgo(folder.modified_at)}
                                                    </span>
                                                </div>
                                            </button>

                                            {/* Expanded Files */}
                                            {expandedFolder === folder.name && (
                                                <div
                                                    className="ml-8 border-l-2 border-border/20 pl-6 py-2 space-y-1.5 animate-in fade-in slide-in-from-top-4 duration-500"
                                                >
                                                    {loadingExpand === folder.name ? (
                                                        <div className="flex items-center py-4 app-text-metadata opacity-30">
                                                            <Loader2 className="w-4 h-4 animate-spin mr-3 opacity-50" />
                                                            Loading files...
                                                        </div>
                                                    ) : (folderFiles[folder.name] || []).filter(f => f.type === 'file').length === 0 ? (
                                                        <div className="py-3 app-text-metadata opacity-20">
                                                            No files found
                                                        </div>
                                                    ) : (
                                                        (folderFiles[folder.name] || [])
                                                            .filter((f) => f.type === 'file')
                                                            .slice(0, 50)
                                                            .map((file) => {
                                                                const { icon: FileIcon, color } = getFileIcon(file.name);
                                                                return (
                                                                    <div
                                                                        key={file.path}
                                                                        className="group/file flex items-center space-x-3 px-4 py-2.5 rounded-xl hover:bg-background-soft transition-all"
                                                                    >
                                                                        <div className={`p-2 rounded-lg bg-background-soft border border-border/20 ${color} opacity-70 group-hover/file:opacity-100 transition-opacity`}>
                                                                            <FileIcon className="w-3.5 h-3.5 flex-shrink-0" />
                                                                        </div>
                                                                        <div className="flex-1 min-w-0">
                                                                            <div className="app-text-technical truncate group-hover/file:text-primary transition-colors" title={file.path}>
                                                                                {file.path}
                                                                            </div>
                                                                            <div className="app-text-technical opacity-40 mt-1">
                                                                                {formatBytes(file.size_bytes)}
                                                                            </div>
                                                                        </div>
                                                                        <div className="flex items-center space-x-1.5 opacity-0 group-hover/file:opacity-100 transition-all transform translate-x-2 group-hover/file:translate-x-0">
                                                                            <Button
                                                                                variant="ghost"
                                                                                size="icon"
                                                                                className="h-8 w-8 rounded-lg text-muted-foreground/20 hover:text-primary hover:bg-primary/5 transition-all active:scale-95 border border-transparent hover:border-primary/20"
                                                                                onClick={() => handleCopy(folder.name, file.path)}
                                                                                title="Copy Content"
                                                                            >
                                                                                {copyingFile === file.path ? (
                                                                                    <div className="app-text-technical text-primary animate-pulse">Copied</div>
                                                                                ) : (
                                                                                    <Copy className="w-3.5 h-3.5" />
                                                                                )}
                                                                            </Button>
                                                                            <Button
                                                                                variant="ghost"
                                                                                size="icon"
                                                                                className="h-8 w-8 rounded-lg text-muted-foreground/20 hover:text-primary hover:bg-primary/5 transition-all active:scale-95 border border-transparent hover:border-primary/20"
                                                                                onClick={() => handlePreview(folder.name, file.path)}
                                                                                title="Open Preview"
                                                                            >
                                                                                <Eye className="w-3.5 h-3.5" />
                                                                            </Button>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>
                        ) : (
                            /* ---- TASK FILES TAB ---- */
                            <div className="p-3">
                                {loadingTask ? (
                                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground/30 animate-pulse">
                                        <Loader2 className="w-8 h-8 animate-spin mb-4 opacity-50" />
                                        <p className="app-text-metadata">Loading project files...</p>
                                    </div>
                                ) : !taskId ? (
                                    <div className="text-center py-16 text-muted-foreground/40">
                                        <FileText className="w-12 h-12 mx-auto mb-4 opacity-10" />
                                        <p className="app-text-technical opacity-60">No active session</p>
                                    </div>
                                ) : taskFiles.length === 0 ? (
                                    <div className="text-center py-16 text-muted-foreground/40">
                                        <FileText className="w-12 h-12 mx-auto mb-4 opacity-10" />
                                        <p className="app-text-technical opacity-60">No files generated yet</p>
                                    </div>
                                ) : (
                                    <>
                                        {/* Project folder badge */}
                                        {taskProjectFolder && (
                                            <div className="flex items-center justify-between px-5 py-4 mb-4 rounded-2xl bg-primary/5 border border-primary/20 shadow-inner">
                                                <div className="flex items-center space-x-3">
                                                    <div className="p-2 bg-primary/10 rounded-xl"><FolderOpen className="w-4 h-4 text-primary" /></div>
                                                    <div>
                                                        <div className="app-text-metadata">Project Folder</div>
                                                        <div className="app-text-technical opacity-40 mt-0.5">{taskProjectFolder}</div>
                                                    </div>
                                                </div>
                                                <Badge
                                                    variant="outline"
                                                    className="app-text-technical border-primary/20 bg-primary/5 text-primary"
                                                >
                                                    {taskFiles.length} FILES
                                                </Badge>
                                            </div>
                                        )}

                                        <div className="space-y-1.5">
                                            {taskFiles.map((file) => {
                                                const { icon: FileIcon, color } = getFileIcon(file.name);
                                                return (
                                                    <div
                                                        key={file.path}
                                                        className="group/file flex items-center space-x-3 px-4 py-2.5 rounded-xl hover:bg-background-soft transition-all"
                                                    >
                                                        <div className={`p-2 rounded-lg bg-background-soft border border-border/20 ${color} opacity-70 group-hover/file:opacity-100 transition-opacity`}>
                                                            <FileIcon className="w-3.5 h-3.5 flex-shrink-0" />
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="app-text-technical truncate group-hover/file:text-primary transition-colors" title={file.path}>
                                                                {file.path}
                                                            </div>
                                                            <div className="app-text-technical opacity-40 mt-1">
                                                                {formatBytes(file.size_bytes)}
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center space-x-1.5 opacity-0 group-hover/file:opacity-100 transition-all transform translate-x-2 group-hover/file:translate-x-0">
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-8 w-8 rounded-lg text-muted-foreground/20 hover:text-primary hover:bg-primary/5 transition-all active:scale-95 border border-transparent hover:border-primary/20"
                                                                onClick={() => handleCopy(taskProjectFolder, file.path)}
                                                                title="Copy Content"
                                                            >
                                                                {copyingFile === file.path ? (
                                                                    <div className="app-text-technical text-primary animate-pulse">Copied</div>
                                                                ) : (
                                                                    <Copy className="w-3.5 h-3.5" />
                                                                )}
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-8 w-8 rounded-lg text-muted-foreground/20 hover:text-primary hover:bg-primary/5 transition-all active:scale-95 border border-transparent hover:border-primary/20"
                                                                onClick={() => handlePreview(taskProjectFolder, file.path)}
                                                                title="Open Preview"
                                                            >
                                                                <Eye className="w-3.5 h-3.5" />
                                                            </Button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* File Preview Overlay */}
            {showPreview && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-background/60 backdrop-blur-3xl transition-all duration-500 animate-in fade-in">
                    <div
                        className="w-full max-w-5xl h-[85vh] bg-card border border-border/40 rounded-2xl shadow-xl flex flex-col overflow-hidden"
                        style={{ animation: 'previewAppear 0.5s cubic-bezier(0.16, 1, 0.3, 1)' }}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between px-10 py-8 border-b border-border/20 bg-background-soft/40">
                            <div className="flex items-center space-x-6">
                                {previewFile?.loading ? (
                                    <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20 shadow-inner">
                                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                                    </div>
                                ) : (
                                    <div className="p-4 rounded-2xl bg-secondary/60 border border-border/40 shadow-inner">
                                        <FileText className="w-6 h-6 text-muted-foreground/60" />
                                    </div>
                                )}
                                <div>
                                    <h3 className="text-xl font-bold text-foreground truncate max-w-[500px] tracking-tight">
                                        {previewFile?.path}
                                    </h3>
                                    <div className="flex items-center gap-3 mt-2">
                                        <div className="app-text-metadata opacity-40">Source: {previewFile?.folder}</div>
                                        <div className="w-1 h-1 rounded-full bg-border/40" />
                                        <div className="app-text-metadata opacity-40">Size: {formatBytes(previewFile?.size)}</div>
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center space-x-4">
                                <Button
                                    variant="outline"
                                    className="h-10 px-5 rounded-xl app-text-metadata border-border/20 bg-card hover:bg-background-soft transition-all"
                                    onClick={() => {
                                        if (previewFile?.content) {
                                            navigator.clipboard.writeText(previewFile.content);
                                        }
                                    }}
                                >
                                    <Copy className="w-4 h-4 mr-2 text-primary/60" />
                                    Copy Content
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-10 w-10 rounded-xl text-muted-foreground/30 hover:text-red-500 hover:bg-red-500/5 transition-all"
                                    onClick={() => setShowPreview(false)}
                                >
                                    <X className="w-5 h-5" />
                                </Button>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="flex-1 overflow-auto p-12 bg-background-soft/20 custom-scrollbar">
                            {previewFile?.loading ? (
                                <div className="h-full flex flex-col items-center justify-center space-y-4 text-muted-foreground/40">
                                    <Loader2 className="w-10 h-10 animate-spin text-primary/40" />
                                    <p className="app-text-metadata">Reading file content...</p>
                                </div>
                            ) : previewFile?.error ? (
                                <div className="h-full flex flex-col items-center justify-center space-y-4 text-red-500/60">
                                    <div className="p-5 rounded-2xl bg-red-500/5 border border-red-500/10">
                                        <ZapOff className="w-8 h-8 opacity-40" />
                                    </div>
                                    <p className="app-text-metadata">{previewFile.error}</p>
                                </div>
                            ) : (
                                <div className="relative group/view">
                                    <pre className="app-text-technical text-foreground/70 leading-relaxed whitespace-pre font-['JetBrains_Mono',monospace] selection:bg-primary/20">
                                        {previewFile?.content || '// No content available'}
                                    </pre>
                                    {previewFile?.truncated && (
                                        <div className="mt-8 p-5 rounded-xl bg-amber-500/5 border border-amber-500/10 text-amber-600/60 app-text-metadata text-center">
                                            Content truncated at 500KB limit. Open the file in your code editor for full content.
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* CSS Animations */}
            <style>{`
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        @keyframes previewAppear {
          from { opacity: 0; transform: scale(0.98) translateY(20px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
        </div>
    );
};

export default WorkspaceExplorer;

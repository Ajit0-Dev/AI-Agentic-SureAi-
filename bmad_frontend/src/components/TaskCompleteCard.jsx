import React, { useState } from 'react';
import { PackageOpen, DownloadCloud, Code2, FolderTree, RefreshCw } from 'lucide-react';

const TaskCompleteCard = ({ taskId, monitorData, onOpenWorkspace }) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(null);

  if (!monitorData || monitorData.status !== 'completed') return null;

  const projectFolder = monitorData.workspace_files?.project_folder || 'Project Ready';
  const fileCount = monitorData.workspace_files?.files?.length || 0;

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      setDownloadError(null);

      const response = await fetch(`http://127.0.0.1:8000/api/tasks/${taskId}/download`);
      if (!response.ok) throw new Error('Download failed');

      // Trigger browser download via blob
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `${projectFolder}.zip`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
    } catch (error) {
      console.error('Download error:', error);
      setDownloadError('Failed to generate ZIP. Project might be empty.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="max-w-3xl mt-12 mb-6 p-10 rounded-3xl bg-card border border-border/60 shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-700 group">
      {/* Decorative Glow */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none group-hover:bg-emerald-500/10 transition-all duration-1000" />

      <div className="flex items-start gap-8 relative z-10">
        <div className="p-5 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 shadow-inner">
          <PackageOpen className="w-10 h-10 text-emerald-500" />
        </div>

        <div className="flex-1 flex flex-col gap-3">
          <div className="space-y-1">
            <h3 className="text-3xl font-bold text-foreground tracking-tighter uppercase">
              Task Completed
            </h3>
            <p className="text-muted-foreground/40 app-text-label leading-relaxed max-w-xl">
              The AI has finished generating your project files and updates. You can now download or view the results.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 mt-4 mb-6">
            <span className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-background-soft border border-border/40 app-text-metadata shadow-sm">
              <FolderTree className="w-3.5 h-3.5 text-primary/60" />
              {projectFolder}
            </span>
            <span className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-background-soft border border-border/40 app-text-metadata shadow-sm">
              <Code2 className="w-3.5 h-3.5 text-emerald-500/60" />
              {fileCount} Files Generated
            </span>
          </div>

          {downloadError && (
            <p className="app-text-metadata text-red-500 mb-4 bg-red-500/5 p-3 rounded-xl border border-red-500/10">{downloadError}</p>
          )}

          <div className="flex gap-5">
            <button
              onClick={handleDownload}
              disabled={isDownloading}
              className="flex items-center justify-center gap-3 px-8 py-3.5 bg-emerald-500 text-white app-text-metadata rounded-xl shadow-2xl shadow-emerald-500/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-50 border border-emerald-400/20"
            >
              {isDownloading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <DownloadCloud className="w-5 h-5" />
              )}
              {isDownloading ? 'Downloading...' : 'Download Files'}
            </button>

            <button
              onClick={onOpenWorkspace}
              className="px-8 py-3.5 bg-background-soft text-muted-foreground/60 border border-border/60 app-text-metadata rounded-xl hover:bg-secondary hover:text-foreground active:scale-95 transition-all shadow-sm"
            >
              View Workspace
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaskCompleteCard;

import React from 'react';
import { Activity, CheckCircle, XCircle, Clock } from 'lucide-react';

const MonitorStats = ({ tasks = [] }) => {
  const stats = {
    total: tasks.length,
    completed: tasks.filter(t => t.status === 'completed').length,
    in_progress: tasks.filter(t => t.status === 'in_progress').length,
    failed: tasks.filter(t => t.status === 'failed').length
  };

  const StatItem = ({ icon: Icon, value, label, colorClass }) => (
    <div className="flex items-center gap-2.5 px-4 py-2 border-r border-white/5 last:border-0 hover:bg-white/5 transition-colors group">
      <div className={`p-2 rounded-lg ${colorClass} bg-opacity-10 shadow-inner group-hover:scale-110 transition-transform`}>
        <Icon className={`w-4 h-4 ${colorClass.replace('bg-', 'text-')}`} />
      </div>
      <div className="flex flex-col">
        <span className="app-text-label leading-none mb-1">{value}</span>
        <span className="app-text-metadata opacity-60 group-hover:opacity-100 transition-opacity">{label}</span>
      </div>
    </div>
  );

  return (
    <div className="flex items-center overflow-hidden">
      <StatItem 
        icon={Activity} 
        value={stats.in_progress} 
        label="Active" 
        colorClass="bg-blue-500" 
      />
      <StatItem 
        icon={CheckCircle} 
        value={stats.completed} 
        label="Done" 
        colorClass="bg-emerald-500" 
      />
      <StatItem 
        icon={XCircle} 
        value={stats.failed} 
        label="Failed" 
        colorClass="bg-rose-500" 
      />
      <StatItem 
        icon={Clock} 
        value={stats.total} 
        label="Total" 
        colorClass="bg-white/20" 
      />
    </div>
  );
};

export default MonitorStats;

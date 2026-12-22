import React, { useState, useEffect } from 'react';
import { X, User, Activity, Settings, ShieldCheck, Mail, Save, Key, Shield, UserCircle, LogOut, Edit, RefreshCw, Bot, Workflow } from 'lucide-react';
import { Button } from './ui/button';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../config/environment';
import { motion, AnimatePresence } from 'framer-motion';
import { Input } from './ui/input';

const UserProfile = ({ onClose }) => {
  const { user, getAuthHeader, updateUser, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('account');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Form states
  const [displayName, setDisplayName] = useState(user?.full_name || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/profile/stats`, {
          headers: getAuthHeader()
        });
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (err) {
        console.error("Failed to fetch profile stats", err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE_URL}/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader()
        },
        body: JSON.stringify({ full_name: displayName })
      });
      if (res.ok) {
        const updatedData = await res.json();
        updateUser(updatedData);
      }
    } catch (err) {
      console.error("Update failed", err);
    } finally {
      setSaving(false);
    }
  };

  const isAdmin = user?.role === 'SUPERADMIN';

  const tabs = [
    { id: 'account', label: 'Identity', icon: UserCircle },
    { id: 'usage', label: 'Stats', icon: Activity },
    { id: 'security', label: 'Security', icon: Shield },
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Semi-transparent Backdrop */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-background/60 backdrop-blur-md" 
        onClick={onClose} 
      />
      
      {/* Standard Compact Modal Container */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="relative w-full max-w-xl h-auto max-h-[85vh] bg-secondary/80 backdrop-blur-[40px] border border-white/10 rounded-[32px] overflow-hidden shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] flex flex-col"
      >
        
        {/* Simple Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/5 bg-white/5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20">
               <UserCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-foreground tracking-tight">System Profile</h2>
              <p className="app-text-metadata opacity-60">Node Identity Management</p>
            </div>
          </div>
          <Button 
            onClick={onClose}
            variant="ghost"
            size="icon"
            className="rounded-full hover:bg-white/10 w-9 h-9 transition-all"
          >
            <X className="w-4 h-4 text-muted-foreground" />
          </Button>
        </div>

        {/* Clean Top Navigation Tabs - Horizontal */}
        <div className="flex px-6 pt-5 gap-6 border-b border-white/5">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative pb-4 app-text-metadata transition-all px-1 ${
                activeTab === tab.id 
                  ? 'text-primary' 
                  : 'text-muted-foreground/40 hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <tab.icon className={`w-3.5 h-3.5 ${activeTab === tab.id ? 'text-primary' : 'opacity-40'}`} />
                {tab.label}
              </div>
              {activeTab === tab.id && (
                <motion.div 
                  layoutId="profile-tab-line"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full shadow-[0_0_10px_rgba(var(--primary),0.5)]"
                />
              )}
            </button>
          ))}
        </div>

        {/* Content Section (Scrollable) */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'account' && (
                <div className="space-y-8">
                  {/* Identity Detail Header */}
                  <div className="flex items-center gap-6 p-5 rounded-3xl bg-white/5 border border-white/5">
                    <div className="w-20 h-20 rounded-[24px] bg-gradient-to-br from-primary to-blue-600 text-white flex items-center justify-center text-4xl font-black shadow-xl">
                      {user?.username?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div>
                      <h3 className="text-2xl font-black text-foreground tracking-tighter mb-1.5">{user?.username}</h3>
                      <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full app-text-technical shadow-lg ${
                        isAdmin ? 'bg-amber-500/20 text-amber-500 border border-amber-500/10' : 'bg-primary/20 text-primary border border-primary/10'
                      }`}>
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {user?.role || 'User'}
                      </div>
                    </div>
                  </div>

                  {/* Settings Fields */}
                  <div className="grid grid-cols-1 gap-6">
                    <div className="space-y-2">
                      <label className="app-text-metadata ml-2">Public Manifest Name</label>
                      <Input 
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="h-14 bg-white/5 border-white/10 rounded-2xl px-5 text-sm font-bold focus:ring-primary/20"
                        placeholder="John Doe"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="app-text-metadata ml-2">Secure Communication</label>
                      <div className="flex items-center h-14 bg-white/10 border border-white/5 rounded-2xl px-5 text-sm font-bold text-foreground/40 gap-4">
                         <Mail className="w-4 h-4 opacity-30" />
                         {user?.email || 'orchestrator@sureai.io'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'usage' && (
                <div className="space-y-8">
                  <div className="p-6 rounded-[28px] bg-gradient-to-br from-primary/10 to-blue-600/5 border border-primary/20 relative overflow-hidden group">
                    <div className="absolute -top-12 -right-12 w-32 h-32 bg-primary/10 rounded-full blur-3xl" />
                    <span className="app-text-technical text-primary mb-2 block">Subscription Node</span>
                    <h4 className="text-3xl font-black text-foreground tracking-tighter mb-2">
                      {stats?.tier || (isAdmin ? 'Enterprise Authority' : 'Personal Professional')}
                    </h4>
                    <p className="text-xs font-medium text-muted-foreground/50 max-w-[280px]">Active allocation for high-concurrency neural processing.</p>
                  </div>

                  {loading ? (
                    <div className="py-12 flex items-center justify-center">
                      <RefreshCw className="w-8 h-8 animate-spin text-primary opacity-20" />
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-5">
                      {[
                        { label: 'Neural Agents', val: stats?.custom_agents_count || 0, icon: Bot, color: 'text-blue-400' },
                        { label: 'Active Flows', val: stats?.workflows_count || 0, icon: Workflow, color: 'text-purple-400' },
                      ].map(stat => (
                        <div key={stat.label} className="p-6 rounded-3xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all group">
                           <div className={`w-10 h-10 rounded-xl bg-white/5 mb-4 flex items-center justify-center ${stat.color} group-hover:scale-110 transition-transform`}>
                            <stat.icon className="w-5 h-5" />
                          </div>
                          <div className="app-text-metadata opacity-40 mb-1">{stat.label}</div>
                          <div className="text-3xl font-black text-foreground tracking-tighter">{stat.val}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'security' && (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-10 space-y-6">
                  <div className="relative">
                    <div className="absolute inset-0 bg-primary/20 rounded-full blur-3xl" />
                    <div className="relative w-20 h-20 rounded-[28px] bg-white/5 border border-white/10 flex items-center justify-center">
                      <ShieldCheck className="w-10 h-10 text-primary" />
                    </div>
                  </div>
                  <div className="space-y-3 max-w-[320px]">
                    <h3 className="text-2xl font-black text-foreground tracking-tight">Identity Vault</h3>
                    <p className="text-xs font-medium text-muted-foreground/60 leading-relaxed">
                      Your session is encrypted via AES-256 protocols. For security audits, clear your cache or logout periodically.
                    </p>
                  </div>
                  <Button 
                    variant="outline" 
                    onClick={logout}
                    className="h-12 px-8 rounded-2xl border-red-500/20 text-red-400 hover:bg-red-500/10 hover:text-red-500 transition-all app-text-metadata"
                  >
                    <LogOut className="w-4 h-4 mr-2.5" />
                    Terminate session
                  </Button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer Persistence Action */}
        {activeTab === 'account' && (
          <div className="p-6 border-t border-white/5 bg-secondary/10 flex justify-end">
            <Button 
              onClick={handleSaveProfile} 
              disabled={saving} 
              className="h-13 px-8 rounded-2xl bg-primary text-primary-foreground transition-all app-text-metadata w-full sm:w-auto"
            >
              {saving ? <RefreshCw className="w-4 h-4 mr-3 animate-spin" /> : <Save className="w-4 h-4 mr-3" />}
              Update Manifest
            </Button>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default UserProfile;

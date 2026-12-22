import React, { useState } from 'react';
import { Sun, Moon, LogOut, ChevronRight, Settings, ExternalLink, ShieldCheck, UserCircle, Key, Activity } from 'lucide-react';
import { Button } from './ui/button';
import UserProfile from './UserProfile';
import Breadcrumbs from './ui/Breadcrumbs';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

const NavigationHeader = ({ 
  navigationItems, 
  theme,
  toggleTheme 
}) => {
  const { user, logout } = useAuth();
  const [showProfile, setShowProfile] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  
  return (
    <>
      <div className="flex items-center justify-between px-6 py-2 border-b border-border/5 bg-background/40 backdrop-blur-3xl sticky top-0 z-30 h-16 select-none transition-all duration-500">
        <div className="flex items-center gap-4">
          <Breadcrumbs />
        </div>

        <div className="flex items-center gap-4">
          {/* System Health Indicator */}
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-emerald-500/5 border border-emerald-500/10 rounded-full">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
            <span className="app-text-technical text-emerald-500/80">Node Live</span>
          </div>

          {/* Theme Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="h-9 w-9 rounded-xl bg-secondary/30 border border-border/5 hover:bg-secondary/50 transition-all active:scale-95 group relative"
          >
            <AnimatePresence mode="wait">
              {theme === 'light' ? (
                <motion.div
                  key="sun"
                  initial={{ rotate: -90, opacity: 0, scale: 0.5 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={{ rotate: 90, opacity: 0, scale: 0.5 }}
                  transition={{ duration: 0.2 }}
                >
                  <Sun className="w-4 h-4 text-orange-400" />
                </motion.div>
              ) : (
                <motion.div
                  key="moon"
                  initial={{ rotate: -90, opacity: 0, scale: 0.5 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={{ rotate: 90, opacity: 0, scale: 0.5 }}
                  transition={{ duration: 0.2 }}
                >
                  <Moon className="w-4 h-4 text-blue-400" />
                </motion.div>
              )}
            </AnimatePresence>
          </Button>

          {/* User Identity Area */}
          <div className="flex items-center gap-3 pl-4 border-l border-border/10 relative">
            <button 
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-3 hover:bg-secondary/40 p-1 pr-4 rounded-full transition-all group active:scale-95 border border-transparent hover:border-border/10 shadow-sm"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary via-blue-500 to-indigo-600 p-[1.5px] shadow-lg group-hover:shadow-primary/30 transition-all duration-500">
                <div className="w-full h-full rounded-full bg-background flex items-center justify-center overflow-hidden">
                  <span className="text-foreground app-text-metadata">
                    {user?.username?.charAt(0) || 'U'}
                  </span>
                </div>
              </div>
               <div className="flex flex-col items-start hidden sm:flex">
                 <span className="app-text-label font-black text-foreground/90 leading-none mb-0.5 tracking-tight group-hover:text-primary transition-colors">
                   {user?.username || 'Orchestrator'}
                 </span>
                 <span className="app-text-technical opacity-30 leading-none">
                   {user?.role || 'Operator'}
                 </span>
              </div>
            </button>

            {/* Premium Dropdown Menu */}
            <AnimatePresence>
              {menuOpen && (
                <>
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-40" 
                    onClick={() => setMenuOpen(false)} 
                  />
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 12 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="absolute top-full right-0 mt-3 w-72 bg-background/60 backdrop-blur-[40px] border border-white/10 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.4)] rounded-[28px] p-2 z-50 overflow-hidden"
                  >
                     <div className="px-5 py-5 border-b border-white/5 mb-2 bg-secondary/20 rounded-[22px]">
                      <p className="app-text-metadata text-primary mb-2">Authenticated Identity</p>
                      <p className="app-text-label font-black truncate text-foreground tracking-tight">{user?.email || user?.username}</p>
                       <div className="flex items-center gap-2 mt-3">
                         <div className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
                            <span className="app-text-technical text-emerald-500">Active session</span>
                         </div>
                      </div>
                    </div>
                    
                    <div className="space-y-1">
                      {[
                        { label: 'System Profiles', icon: UserCircle, action: () => setShowProfile(true) },
                        { label: 'Platform Usage', icon: Activity, action: () => setShowProfile(true) },
                        { label: 'Security Vault', icon: Key, action: () => setShowProfile(true) },
                      ].map((item, idx) => (
                         <button 
                          key={idx}
                          onClick={() => { setMenuOpen(false); item.action(); }}
                          className="w-full flex items-center gap-4 px-4 py-3 app-text-metadata text-foreground/50 hover:text-foreground hover:bg-white/5 rounded-2xl transition-all group"
                        >
                          <div className="p-1.5 rounded-lg bg-secondary/40 group-hover:bg-primary/20 group-hover:text-primary transition-colors">
                            <item.icon className="w-3.5 h-3.5" />
                          </div>
                          {item.label}
                          <ChevronRight className="w-3 h-3 ml-auto opacity-10 group-hover:opacity-40 transition-opacity" />
                        </button>
                      ))}
                    </div>
                    
                    <div className="mt-2 pt-2 border-t border-white/5">
                       <button 
                        onClick={() => { setMenuOpen(false); logout(); }}
                        className="w-full flex items-center gap-4 px-4 py-4 app-text-metadata text-red-500/70 hover:text-red-500 hover:bg-red-500/5 rounded-2xl transition-all group"
                      >
                        <LogOut className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                        Terminate session
                      </button>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
      
      {/* Centered Profile Modal */}
      <AnimatePresence>
        {showProfile && (
          <UserProfile onClose={() => setShowProfile(false)} />
        )}
      </AnimatePresence>
    </>
  );
};

export default NavigationHeader;

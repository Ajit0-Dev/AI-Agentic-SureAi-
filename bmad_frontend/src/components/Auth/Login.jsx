import React, { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Alert, AlertDescription } from '../ui/alert';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { Lock, User, Mail, Loader2, Sparkles, LogIn, UserPlus, ShieldCheck, UserCircle, ArrowRight, BrainCircuit, Waves } from 'lucide-react';

const Login = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        const result = await login(username, password);
        if (!result.success) {
          setError(result.error);
        }
      } else {
        const result = await register(username, password, email);
        if (result.success) {
          setIsLogin(true);
          setError('Registration successful! Please login.');
        } else {
          setError(result.error);
        }
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (type) => {
    setLoading(true);
    setError('');
    const credentials = type === 'admin' 
      ? { u: 'sysadmin', p: 'admin123' } 
      : { u: 'demo_user', p: 'user123' };
    
    try {
      const result = await login(credentials.u, credentials.p);
      if (!result.success) {
        setError(result.error);
      }
    } catch (err) {
      setError('Quick login failed.');
    } finally {
      setLoading(false);
    }
  };

  // Form Animation Variants
  const formVariants = {
    hidden: { opacity: 0, x: 20 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
    exit: { opacity: 0, x: -20, transition: { duration: 0.3 } }
  };

  return (
    <div className="flex w-full h-screen bg-background overflow-hidden font-inter selection:bg-primary/30">
      
      {/* CENTERED AUTHENTICATION FORM */}
      <div className="w-full flex items-center justify-center p-6 sm:p-12 relative bg-background">
        
        {/* Mobile Branding (Only visible on small screens) */}
        <div className="absolute top-8 left-8 lg:hidden flex items-center gap-2">
           <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary to-blue-500 flex items-center justify-center">
             <Sparkles className="w-4 h-4 text-white" />
           </div>
           <span className="text-lg font-bold text-foreground">SureAi</span>
        </div>

        <div className="w-full max-w-[420px]">
          
          <div className="mb-10 text-center lg:text-left">
            <h2 className="text-3xl font-bold tracking-tight text-foreground mb-2">
              {isLogin ? 'Welcome back' : 'Create an account'}
            </h2>
            <p className="app-text-label opacity-60">
              {isLogin ? 'Enter your credentials to access the studio' : 'Join the platform to deploy custom agents.'}
            </p>
          </div>

          {mounted && (
            <AnimatePresence mode='wait'>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginBottom: 24 }}
                  exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                >
                  <Alert variant={error.includes('successful') ? 'default' : 'destructive'} className={`${error.includes('successful') ? 'bg-green-500/10 border-green-500/20 text-green-500' : 'bg-red-500/10 border-red-500/20 text-red-500'} py-3 rounded-xl`}>
                    <AlertDescription className="app-text-metadata flex items-center gap-2">
                      {error}
                    </AlertDescription>
                  </Alert>
                </motion.div>
              )}
            </AnimatePresence>
          )}

          <div className="bg-card/50 border border-border/20 rounded-[28px] p-6 sm:p-8 shadow-2xl shadow-background/5">
            <AnimatePresence mode="wait">
              <motion.form 
                key={isLogin ? 'login' : 'register'}
                variants={formVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                onSubmit={handleSubmit} 
                className="space-y-5"
              >
                
                <div className="space-y-1.5 relative group">
                  <Label htmlFor="username" className="app-text-metadata ml-1 group-focus-within:text-primary transition-colors">Username</Label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50 group-focus-within:text-primary transition-colors" />
                    <Input
                      id="username"
                      placeholder="alex_smith"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      className="pl-10 h-12 bg-background border-border/20 focus:border-primary/50 focus:ring-primary/20 rounded-xl transition-all"
                    />
                  </div>
                </div>

                {!isLogin && (
                  <div className="space-y-1.5 relative group">
                    <Label htmlFor="email" className="app-text-metadata ml-1 group-focus-within:text-primary transition-colors">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50 group-focus-within:text-primary transition-colors" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="hello@sureai.co"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required={!isLogin}
                        className="pl-10 h-12 bg-background border-border/20 focus:border-primary/50 focus:ring-primary/20 rounded-xl transition-all"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5 relative group">
                  <div className="flex justify-between items-center px-1">
                    <Label htmlFor="password" className="app-text-metadata group-focus-within:text-primary transition-colors">Password</Label>
                    {isLogin && (
                      <button type="button" className="app-text-technical text-primary hover:text-primary transition-colors">
                        Forgot Password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50 group-focus-within:text-primary transition-colors" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="pl-10 h-12 bg-background border-border/20 focus:border-primary/50 focus:ring-primary/20 rounded-xl transition-all font-mono tracking-widest placeholder:tracking-normal placeholder:font-sans"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 mt-2 bg-primary hover:bg-primary/90 text-primary-foreground app-text-label rounded-xl transition-all shadow-[0_0_20px_rgba(var(--primary),0.2)] hover:shadow-[0_0_25px_rgba(var(--primary),0.3)] active:scale-[0.98] border border-primary/20"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin mx-auto" />
                  ) : (
                    <div className="flex items-center justify-center gap-2">
                      {isLogin ? 'Sign In' : 'Create Account'}
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  )}
                </Button>
                
              </motion.form>
            </AnimatePresence>
            
            <div className="mt-8 text-center app-text-label opacity-60">
              {isLogin ? "Don't have an account?" : "Already have an account?"}{' '}
              <button
                onClick={() => setIsLogin(!isLogin)}
                className="text-foreground hover:text-primary font-bold transition-colors underline decoration-border underline-offset-4 hover:decoration-primary"
              >
                {isLogin ? 'Sign up here' : 'Sign in here'}
              </button>
            </div>
            
          </div>

          {/* Quick Demo Access (SSO Style) */}
          <div className="mt-8 border-t border-border/10 pt-8">
            <div className="flex items-center justify-center gap-4 mb-6">
               <div className="h-px bg-border/20 flex-1" />
               <span className="app-text-technical opacity-40">Demo Sandbox SSO</span>
               <div className="h-px bg-border/20 flex-1" />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleQuickLogin('admin')}
                className="h-11 bg-card hover:bg-secondary/40 border-border/20 hover:border-amber-500/30 rounded-xl transition-all group flex items-center justify-center gap-2"
              >
                <div className="w-6 h-6 rounded-md bg-amber-500/10 flex items-center justify-center">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
                </div>
                <span className="app-text-metadata group-hover:text-amber-500 transition-colors">Admin Demo</span>
              </Button>
              
              <Button
                type="button"
                variant="outline"
                onClick={() => handleQuickLogin('user')}
                className="h-11 bg-card hover:bg-secondary/40 border-border/20 hover:border-blue-500/30 rounded-xl transition-all group flex items-center justify-center gap-2"
              >
                <div className="w-6 h-6 rounded-md bg-blue-500/10 flex items-center justify-center">
                  <UserCircle className="w-3.5 h-3.5 text-blue-500" />
                </div>
                <span className="app-text-metadata group-hover:text-blue-500 transition-colors">User Demo</span>
              </Button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};

export default Login;

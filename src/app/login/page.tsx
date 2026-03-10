'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Zap, Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuthStore } from '@/lib/auth-store';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuthStore();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    await new Promise(r => setTimeout(r, 800));
    const result = login(email, password);
    setLoading(false);
    if (result.success) {
      toast.success('Welcome back!');
      router.push('/dashboard');
    } else {
      setError(result.error || 'Login failed');
    }
  };

  const fillDemo = () => { setEmail('demo@nexus.finance'); setPassword('demo123'); };

  return (
    <div className="min-h-screen bg-nexus-bg flex overflow-hidden">
      {/* Left panel */}
      <div className="hidden lg:flex flex-col w-1/2 bg-nexus-surface border-r border-nexus-border p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-nexus-primary/5 to-nexus-secondary/5" />
        <div className="absolute top-1/4 -left-20 w-80 h-80 bg-nexus-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-nexus-secondary/10 rounded-full blur-3xl" />

        <Link href="/" className="flex items-center gap-2.5 relative z-10">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-nexus-primary/30 to-nexus-secondary/30 border border-nexus-primary/40 flex items-center justify-center">
            <Zap className="w-5 h-5 text-nexus-primary" />
          </div>
          <span className="text-lg font-bold">
            <span className="bg-gradient-to-r from-nexus-primary to-nexus-secondary bg-clip-text text-transparent">NEXUS</span>
            <span className="text-nexus-text"> Finance</span>
          </span>
        </Link>

        <div className="flex-1 flex flex-col justify-center relative z-10">
          <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
            <h2 className="text-4xl font-black text-nexus-text mb-4">
              Your edge in the<br />
              <span className="bg-gradient-to-r from-nexus-primary to-nexus-secondary bg-clip-text text-transparent">financial markets</span>
            </h2>
            <p className="text-nexus-text-muted text-lg mb-10">Real-time analytics, AI insights, and professional backtesting tools.</p>
            <div className="space-y-4">
              {[
                { stat: '$2.4T+', label: 'Assets tracked globally' },
                { stat: '0.3ms', label: 'Average data latency' },
                { stat: '99.9%', label: 'Platform uptime SLA' },
              ].map(item => (
                <div key={item.stat} className="flex items-center gap-4 p-4 rounded-xl bg-nexus-card/50 border border-nexus-border">
                  <span className="text-2xl font-black text-nexus-primary">{item.stat}</span>
                  <span className="text-sm text-nexus-text-muted">{item.label}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          {/* Mobile logo */}
          <Link href="/" className="flex items-center gap-2 mb-8 lg:hidden">
            <Zap className="w-5 h-5 text-nexus-primary" />
            <span className="font-bold text-nexus-text">NEXUS Finance</span>
          </Link>

          <h1 className="text-3xl font-black text-nexus-text mb-2">Welcome back</h1>
          <p className="text-nexus-text-muted mb-8">Sign in to your account to continue</p>

          {/* Demo banner */}
          <button
            onClick={fillDemo}
            className="w-full mb-6 p-3 rounded-xl bg-nexus-primary/10 border border-nexus-primary/30 text-sm text-nexus-primary hover:bg-nexus-primary/15 transition-all flex items-center justify-between"
          >
            <span>Use demo account</span>
            <span className="font-mono text-xs">demo@nexus.finance / demo123</span>
          </button>

          <div className="flex items-center gap-3 mb-6">
            <div className="flex-1 h-px bg-nexus-border" />
            <span className="text-xs text-nexus-text-dim">or sign in manually</span>
            <div className="flex-1 h-px bg-nexus-border" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 p-3 rounded-xl bg-nexus-down/10 border border-nexus-down/20 text-nexus-down text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
              </motion.div>
            )}

            <div>
              <label className="text-xs text-nexus-text-muted mb-1.5 block font-medium">Email address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-nexus-text-dim" />
                <input
                  type="email" value={email} onChange={e => setEmail(e.target.value)} required
                  placeholder="you@example.com"
                  className="w-full h-11 pl-10 pr-4 text-sm bg-nexus-card border border-nexus-border rounded-xl text-nexus-text placeholder:text-nexus-text-dim focus:outline-none focus:border-nexus-primary/60 transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1.5">
                <label className="text-xs text-nexus-text-muted font-medium">Password</label>
                <a href="#" className="text-xs text-nexus-primary hover:text-nexus-primary/80 transition-colors">Forgot password?</a>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-nexus-text-dim" />
                <input
                  type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required
                  placeholder="••••••••"
                  className="w-full h-11 pl-10 pr-10 text-sm bg-nexus-card border border-nexus-border rounded-xl text-nexus-text placeholder:text-nexus-text-dim focus:outline-none focus:border-nexus-primary/60 transition-colors"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-nexus-text-dim hover:text-nexus-text transition-colors">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit" disabled={loading}
              className="w-full h-11 flex items-center justify-center gap-2 bg-nexus-primary text-nexus-bg rounded-xl font-bold text-sm hover:bg-nexus-primary/80 transition-all disabled:opacity-60 disabled:cursor-wait shadow-lg shadow-nexus-primary/20"
            >
              {loading ? (
                <><span className="w-4 h-4 border-2 border-nexus-bg/30 border-t-nexus-bg rounded-full animate-spin" /> Signing in...</>
              ) : (
                <>Sign In <ArrowRight className="w-4 h-4" /></>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-nexus-text-dim mt-6">
            Don't have an account?{' '}
            <Link href="/register" className="text-nexus-primary hover:text-nexus-primary/80 font-medium transition-colors">
              Create one free
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}

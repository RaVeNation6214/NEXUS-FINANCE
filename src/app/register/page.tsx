'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Zap, Mail, Lock, User, Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle } from 'lucide-react';
import { useAuthStore } from '@/lib/auth-store';
import toast from 'react-hot-toast';

const PASSWORD_RULES = [
  { label: 'At least 6 characters', check: (p: string) => p.length >= 6 },
  { label: 'Contains a number', check: (p: string) => /\d/.test(p) },
  { label: 'Contains a letter', check: (p: string) => /[a-zA-Z]/.test(p) },
];

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { register } = useAuthStore();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    await new Promise(r => setTimeout(r, 900));
    const result = register(name, email, password);
    setLoading(false);
    if (result.success) {
      toast.success('Account created! Welcome to NEXUS Finance.');
      router.push('/dashboard');
    } else {
      setError(result.error || 'Registration failed');
    }
  };

  return (
    <div className="min-h-screen bg-nexus-bg flex overflow-hidden">
      {/* Left panel */}
      <div className="hidden lg:flex flex-col w-1/2 bg-nexus-surface border-r border-nexus-border p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-nexus-secondary/5 to-nexus-primary/5" />
        <div className="absolute top-1/3 -left-20 w-80 h-80 bg-nexus-secondary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 -right-20 w-80 h-80 bg-nexus-primary/10 rounded-full blur-3xl" />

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
              Start your financial<br />
              <span className="bg-gradient-to-r from-nexus-secondary to-nexus-primary bg-clip-text text-transparent">journey today</span>
            </h2>
            <p className="text-nexus-text-muted text-lg mb-10">Free account. No credit card required. Upgrade anytime.</p>
            <div className="space-y-3">
              {[
                'Real-time market data for 10,000+ assets',
                'AI-powered portfolio analysis & advice',
                'Professional backtesting engine',
                'Smart price alerts & notifications',
                'Risk management dashboard',
              ].map(f => (
                <div key={f} className="flex items-center gap-3 text-sm text-nexus-text-muted">
                  <CheckCircle className="w-4 h-4 text-nexus-up flex-shrink-0" />{f}
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <Link href="/" className="flex items-center gap-2 mb-8 lg:hidden">
            <Zap className="w-5 h-5 text-nexus-primary" />
            <span className="font-bold text-nexus-text">NEXUS Finance</span>
          </Link>

          <h1 className="text-3xl font-black text-nexus-text mb-2">Create your account</h1>
          <p className="text-nexus-text-muted mb-8">Join 50,000+ investors on NEXUS Finance</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 p-3 rounded-xl bg-nexus-down/10 border border-nexus-down/20 text-nexus-down text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
              </motion.div>
            )}

            <div>
              <label className="text-xs text-nexus-text-muted mb-1.5 block font-medium">Full name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-nexus-text-dim" />
                <input
                  type="text" value={name} onChange={e => setName(e.target.value)} required
                  placeholder="Alex Johnson"
                  className="w-full h-11 pl-10 pr-4 text-sm bg-nexus-card border border-nexus-border rounded-xl text-nexus-text placeholder:text-nexus-text-dim focus:outline-none focus:border-nexus-primary/60 transition-colors"
                />
              </div>
            </div>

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
              <label className="text-xs text-nexus-text-muted mb-1.5 block font-medium">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-nexus-text-dim" />
                <input
                  type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required
                  placeholder="Create a strong password"
                  className="w-full h-11 pl-10 pr-10 text-sm bg-nexus-card border border-nexus-border rounded-xl text-nexus-text placeholder:text-nexus-text-dim focus:outline-none focus:border-nexus-primary/60 transition-colors"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-nexus-text-dim hover:text-nexus-text transition-colors">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {password && (
                <div className="mt-2 space-y-1">
                  {PASSWORD_RULES.map(rule => (
                    <div key={rule.label} className={`flex items-center gap-1.5 text-xs ${rule.check(password) ? 'text-nexus-up' : 'text-nexus-text-dim'}`}>
                      <CheckCircle className={`w-3 h-3 ${rule.check(password) ? 'text-nexus-up' : 'text-nexus-border'}`} />
                      {rule.label}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit" disabled={loading}
              className="w-full h-11 flex items-center justify-center gap-2 bg-nexus-primary text-nexus-bg rounded-xl font-bold text-sm hover:bg-nexus-primary/80 transition-all disabled:opacity-60 disabled:cursor-wait shadow-lg shadow-nexus-primary/20"
            >
              {loading ? (
                <><span className="w-4 h-4 border-2 border-nexus-bg/30 border-t-nexus-bg rounded-full animate-spin" /> Creating account...</>
              ) : (
                <>Create Account <ArrowRight className="w-4 h-4" /></>
              )}
            </button>

            <p className="text-xs text-center text-nexus-text-dim">
              By creating an account, you agree to our{' '}
              <a href="#" className="text-nexus-primary">Terms of Service</a> and{' '}
              <a href="#" className="text-nexus-primary">Privacy Policy</a>
            </p>
          </form>

          <p className="text-center text-sm text-nexus-text-dim mt-6">
            Already have an account?{' '}
            <Link href="/login" className="text-nexus-primary hover:text-nexus-primary/80 font-medium transition-colors">
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}

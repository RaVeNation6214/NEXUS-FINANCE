'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/auth-store';
import {
  Zap, TrendingUp, BarChart3, Bot, Shield, Globe,
  ArrowRight, CheckCircle, Star, Users, Activity,
  FlaskConical, Bell, Briefcase, ChevronRight,
} from 'lucide-react';

const FEATURES = [
  { icon: BarChart3, title: 'Real-Time Analytics', desc: 'Live candlestick charts, technical indicators (RSI, MACD, Bollinger Bands), and market heatmaps across all asset classes.' },
  { icon: Briefcase, title: 'Portfolio Tracking', desc: 'Monitor P&L, risk metrics, asset allocation, and performance vs benchmarks with Sharpe, Beta, VaR analysis.' },
  { icon: FlaskConical, title: 'Strategy Backtesting', desc: 'Write Python strategies, backtest on 4 years of data, analyze equity curves, drawdowns, and full trade logs.' },
  { icon: Bot, title: 'AI Financial Assistant', desc: 'Gemini AI for market analysis, portfolio advice, strategy generation, and educational explanations on demand.' },
  { icon: Bell, title: 'Smart Price Alerts', desc: 'Set price thresholds and conditional alerts. Get notified instantly when markets hit your targets.' },
  { icon: Shield, title: 'Risk Management', desc: 'Deep risk analytics: concentration warnings, drawdown analysis, VaR, correlation matrices, and radar scoring.' },
];

const STATS = [
  { label: 'Assets Tracked', value: '10,000+' },
  { label: 'Active Users', value: '50K+' },
  { label: 'Strategies Built', value: '125K+' },
  { label: 'Data Points/Day', value: '2B+' },
];

const PLANS = [
  {
    name: 'Free', price: '$0', period: 'forever',
    features: ['20 assets tracked', '1 portfolio', 'Basic charts', '10 AI queries/day', 'Email alerts'],
    cta: 'Get Started', highlight: false,
  },
  {
    name: 'Pro', price: '$29', period: '/month',
    features: ['Unlimited assets', '10 portfolios', 'Advanced charts', 'Unlimited AI', 'All alerts', 'Strategy backtesting', 'Risk analytics'],
    cta: 'Start Pro Trial', highlight: true,
  },
  {
    name: 'Enterprise', price: '$99', period: '/month',
    features: ['Everything in Pro', 'API access', 'Custom strategies', 'Priority support', 'Team collaboration', 'White-label option'],
    cta: 'Contact Sales', highlight: false,
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated) router.push('/dashboard');
  }, [isAuthenticated, router]);

  return (
    <div className="min-h-screen bg-nexus-bg text-nexus-text overflow-x-hidden">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-nexus-border/50 bg-nexus-bg/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-nexus-primary/30 to-nexus-secondary/30 border border-nexus-primary/40 flex items-center justify-center">
              <Zap className="w-4 h-4 text-nexus-primary" />
            </div>
            <span className="text-base font-bold">
              <span className="bg-gradient-to-r from-nexus-primary to-nexus-secondary bg-clip-text text-transparent">NEXUS</span>
              <span className="text-nexus-text"> Finance</span>
            </span>
          </div>
          <div className="hidden md:flex items-center gap-6 text-sm text-nexus-text-muted">
            {['Features', 'Pricing'].map(item => (
              <a key={item} href={`#${item.toLowerCase()}`} className="hover:text-nexus-text transition-colors">{item}</a>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-nexus-text-muted hover:text-nexus-text transition-colors px-4 py-2">
              Sign In
            </Link>
            <Link href="/register" className="text-sm font-medium bg-nexus-primary text-nexus-bg px-4 py-2 rounded-xl hover:bg-nexus-primary/80 transition-all">
              Get Started Free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-24 px-6 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-nexus-primary/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-20 left-1/4 w-[300px] h-[300px] bg-nexus-secondary/5 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-5xl mx-auto text-center relative">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-nexus-primary/10 border border-nexus-primary/20 text-nexus-primary text-xs font-medium mb-6">
              <Zap className="w-3 h-3" /> Powered by Google Gemini AI
            </div>
            <h1 className="text-6xl font-black mb-6 leading-tight">
              <span className="text-nexus-text">The Future of</span><br />
              <span className="bg-gradient-to-r from-nexus-primary to-nexus-secondary bg-clip-text text-transparent">
                Financial Analytics
              </span>
            </h1>
            <p className="text-xl text-nexus-text-muted max-w-2xl mx-auto mb-10 leading-relaxed">
              Real-time market data, AI-powered insights, portfolio management, and strategy backtesting — all in one platform.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Link href="/register" className="flex items-center gap-2 px-8 py-4 bg-nexus-primary text-nexus-bg rounded-2xl font-bold text-base hover:bg-nexus-primary/80 transition-all shadow-lg shadow-nexus-primary/20">
                Start for Free <ArrowRight className="w-5 h-5" />
              </Link>
              <Link href="/login" className="flex items-center gap-2 px-8 py-4 bg-nexus-card border border-nexus-border rounded-2xl font-medium text-base hover:border-nexus-border-light transition-all">
                Sign In <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            <p className="text-xs text-nexus-text-dim mt-4">
              Quick demo: <span className="text-nexus-primary font-mono">demo@nexus.finance</span> / <span className="text-nexus-primary font-mono">demo123</span>
            </p>
          </motion.div>
        </div>

        {/* Dashboard mockup */}
        <motion.div
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="max-w-6xl mx-auto mt-16 relative"
        >
          <div className="rounded-2xl border border-nexus-border overflow-hidden shadow-2xl shadow-nexus-primary/5">
            <div className="h-8 bg-nexus-surface border-b border-nexus-border flex items-center gap-2 px-4">
              {['#ff3366','#f59e0b','#00ff88'].map(c => <div key={c} className="w-3 h-3 rounded-full" style={{ background: c }} />)}
              <span className="text-xs text-nexus-text-dim ml-2 font-mono">nexus.finance/dashboard</span>
            </div>
            <div className="bg-nexus-bg p-6 grid grid-cols-4 gap-4">
              {[
                { label: 'Portfolio Value', value: '$125,840', change: '+27.7%', up: true },
                { label: "Today's P&L", value: '+$2,341', change: '+1.89%', up: true },
                { label: 'S&P 500', value: '5,482', change: '+0.59%', up: true },
                { label: 'BTC/USD', value: '$67,842', change: '+1.87%', up: true },
              ].map((item, i) => (
                <div key={i} className="bg-nexus-card border border-nexus-border rounded-xl p-3">
                  <p className="text-[10px] text-nexus-text-dim uppercase tracking-wide">{item.label}</p>
                  <p className="text-lg font-bold text-nexus-text mt-1 font-mono">{item.value}</p>
                  <span className={`text-xs font-bold ${item.up ? 'text-nexus-up' : 'text-nexus-down'}`}>{item.change}</span>
                </div>
              ))}
              <div className="col-span-3 bg-nexus-card border border-nexus-border rounded-xl p-3 h-32 flex items-center justify-center">
                <div className="w-full h-20 flex items-end gap-px">
                  {Array.from({ length: 60 }, (_, i) => {
                    const h = 20 + Math.sin(i / 5) * 20 + Math.random() * 30 + 20;
                    const up = i > 30;
                    return <div key={i} className="flex-1 rounded-sm" style={{ height: `${Math.min(h, 100)}%`, background: up ? '#00ff8830' : '#00d4ff20', borderTop: `1px solid ${up ? '#00ff8860' : '#00d4ff40'}` }} />;
                  })}
                </div>
              </div>
              <div className="bg-nexus-card border border-nexus-border rounded-xl p-3 h-32 flex flex-col gap-2 justify-center">
                {[['AAPL','▲ +1.53%','text-nexus-up'],['NVDA','▼ -1.80%','text-nexus-down'],['BTC','▲ +1.87%','text-nexus-up']].map(([s,c,cls]) => (
                  <div key={s} className="flex justify-between text-xs">
                    <span className="text-nexus-text-muted font-bold">{s}</span>
                    <span className={cls as string}>{c}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="absolute -bottom-1 left-0 right-0 h-20 bg-gradient-to-t from-nexus-bg to-transparent pointer-events-none" />
        </motion.div>
      </section>

      {/* Stats */}
      <section className="py-16 border-y border-nexus-border/50 bg-nexus-surface/30">
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-4 gap-8">
          {STATS.map((stat, i) => (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} viewport={{ once: true }} className="text-center">
              <p className="text-4xl font-black bg-gradient-to-r from-nexus-primary to-nexus-secondary bg-clip-text text-transparent">{stat.value}</p>
              <p className="text-sm text-nexus-text-dim mt-1">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-black text-nexus-text mb-4">Everything You Need</h2>
            <p className="text-nexus-text-muted text-lg">Professional-grade tools for every type of investor</p>
          </div>
          <div className="grid grid-cols-3 gap-6">
            {FEATURES.map((f, i) => (
              <motion.div key={f.title} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} viewport={{ once: true }} whileHover={{ y: -4 }} className="nexus-card p-6 hover:border-nexus-border-light transition-all cursor-default">
                <div className="w-12 h-12 rounded-2xl bg-nexus-primary/10 border border-nexus-primary/20 flex items-center justify-center mb-4">
                  <f.icon className="w-6 h-6 text-nexus-primary" />
                </div>
                <h3 className="text-base font-bold text-nexus-text mb-2">{f.title}</h3>
                <p className="text-sm text-nexus-text-muted leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 px-6 bg-nexus-surface/20">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-black text-nexus-text mb-4">Simple Pricing</h2>
            <p className="text-nexus-text-muted text-lg">Start free, upgrade when you need more power</p>
          </div>
          <div className="grid grid-cols-3 gap-6">
            {PLANS.map((plan, i) => (
              <motion.div key={plan.name} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} viewport={{ once: true }} className={`relative rounded-2xl p-6 border ${plan.highlight ? 'bg-gradient-to-b from-nexus-primary/10 to-nexus-card border-nexus-primary/40 shadow-lg shadow-nexus-primary/10' : 'nexus-card'}`}>
                {plan.highlight && <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-nexus-primary text-nexus-bg text-xs font-bold px-4 py-1 rounded-full">Most Popular</div>}
                <h3 className="text-lg font-bold text-nexus-text mb-1">{plan.name}</h3>
                <div className="flex items-baseline gap-1 mb-6">
                  <span className="text-4xl font-black text-nexus-text">{plan.price}</span>
                  <span className="text-nexus-text-dim text-sm">{plan.period}</span>
                </div>
                <ul className="space-y-3 mb-6">
                  {plan.features.map(f => (
                    <li key={f} className="flex items-center gap-2 text-sm text-nexus-text-muted">
                      <CheckCircle className="w-4 h-4 text-nexus-up flex-shrink-0" />{f}
                    </li>
                  ))}
                </ul>
                <Link href="/register" className={`block text-center py-3 rounded-xl font-medium text-sm transition-all ${plan.highlight ? 'bg-nexus-primary text-nexus-bg hover:bg-nexus-primary/80' : 'bg-nexus-card border border-nexus-border hover:border-nexus-border-light text-nexus-text'}`}>
                  {plan.cta}
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} className="max-w-3xl mx-auto text-center bg-gradient-to-r from-nexus-primary/10 via-nexus-secondary/10 to-nexus-primary/10 border border-nexus-primary/20 rounded-3xl p-16">
          <Zap className="w-12 h-12 text-nexus-primary mx-auto mb-4" />
          <h2 className="text-4xl font-black text-nexus-text mb-4">Ready to Trade Smarter?</h2>
          <p className="text-nexus-text-muted text-lg mb-8">Join 50,000+ investors using NEXUS Finance to make better decisions.</p>
          <Link href="/register" className="inline-flex items-center gap-2 px-10 py-4 bg-nexus-primary text-nexus-bg rounded-2xl font-bold text-base hover:bg-nexus-primary/80 transition-all shadow-lg shadow-nexus-primary/20">
            Create Free Account <ArrowRight className="w-5 h-5" />
          </Link>
        </motion.div>
      </section>

      <footer className="border-t border-nexus-border py-10 px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-nexus-primary" />
            <span className="text-sm font-bold text-nexus-text">NEXUS Finance</span>
          </div>
          <p className="text-xs text-nexus-text-dim">© 2026 NEXUS Finance. Demo platform. Not financial advice.</p>
        </div>
      </footer>
    </div>
  );
}

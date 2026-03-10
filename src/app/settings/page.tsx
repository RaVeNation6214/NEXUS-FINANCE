'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  User, Bell, Shield, Palette, Key, CreditCard, LogOut,
  Save, Camera, Mail, Globe, DollarSign, AlertTriangle, CheckCircle,
  ChevronRight,
} from 'lucide-react';
import { useAuthStore } from '@/lib/auth-store';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

const SECTIONS = [
  { key: 'profile', label: 'Profile', icon: User },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'preferences', label: 'Preferences', icon: Palette },
  { key: 'security', label: 'Security', icon: Shield },
  { key: 'api', label: 'API Keys', icon: Key },
  { key: 'billing', label: 'Billing', icon: CreditCard },
];

export default function SettingsPage() {
  const { user, logout, updatePreferences, updateProfile } = useAuthStore();
  const router = useRouter();
  const [activeSection, setActiveSection] = useState('profile');
  const [profileForm, setProfileForm] = useState({ name: user?.name || '', email: user?.email || '' });
  const [notifs, setNotifs] = useState({ priceAlerts: true, portfolioUpdates: true, newsDigest: false, weeklyReport: true, aiInsights: true });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await new Promise(r => setTimeout(r, 700));
    if (activeSection === 'profile') updateProfile(profileForm);
    setSaving(false);
    toast.success('Settings saved!');
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
    toast.success('Logged out successfully');
  };

  return (
    <div className="p-6 animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-nexus-text">Settings</h1>
        <p className="text-sm text-nexus-text-dim mt-1">Manage your account and preferences</p>
      </div>

      <div className="flex gap-6">
        {/* Sidebar */}
        <div className="w-56 flex-shrink-0">
          <div className="nexus-card p-3 space-y-1">
            {SECTIONS.map(s => (
              <button key={s.key} onClick={() => setActiveSection(s.key)}
                className={cn('w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all', activeSection === s.key ? 'bg-nexus-primary/15 text-nexus-primary border border-nexus-primary/20' : 'text-nexus-text-muted hover:text-nexus-text hover:bg-nexus-border/40')}>
                <s.icon className="w-4 h-4" /> {s.label}
              </button>
            ))}
            <div className="pt-2 border-t border-nexus-border mt-2">
              <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-nexus-down hover:bg-nexus-down/10 transition-all">
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-5">
          {activeSection === 'profile' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
              <div className="nexus-card p-6">
                <h2 className="text-base font-bold text-nexus-text mb-5">Profile Information</h2>
                {/* Avatar */}
                <div className="flex items-center gap-4 mb-6">
                  <div className="relative">
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-nexus-primary to-nexus-secondary flex items-center justify-center text-2xl font-black text-nexus-bg">
                      {user?.name?.charAt(0) || 'N'}
                    </div>
                    <button className="absolute -bottom-1 -right-1 w-7 h-7 bg-nexus-card border border-nexus-border rounded-lg flex items-center justify-center hover:border-nexus-primary/50 transition-colors">
                      <Camera className="w-3.5 h-3.5 text-nexus-text-dim" />
                    </button>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-nexus-text">{user?.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={cn('text-xs px-2.5 py-0.5 rounded-full font-bold border', {
                        'bg-nexus-primary/15 text-nexus-primary border-nexus-primary/30': user?.plan === 'pro',
                        'bg-nexus-accent/15 text-nexus-accent border-nexus-accent/30': user?.plan === 'enterprise',
                        'bg-nexus-border text-nexus-text-dim border-nexus-border': user?.plan === 'free',
                      })}>
                        {user?.plan?.toUpperCase()} Plan
                      </span>
                      <span className="text-xs text-nexus-text-dim">Member since {user?.joinedAt}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: 'Full Name', key: 'name', icon: User, placeholder: 'Your name' },
                    { label: 'Email Address', key: 'email', icon: Mail, placeholder: 'you@example.com', type: 'email' },
                  ].map(f => (
                    <div key={f.key}>
                      <label className="text-xs text-nexus-text-muted mb-1.5 block font-medium">{f.label}</label>
                      <div className="relative">
                        <f.icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-nexus-text-dim" />
                        <input
                          type={f.type || 'text'}
                          value={(profileForm as any)[f.key]}
                          onChange={e => setProfileForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                          placeholder={f.placeholder}
                          className="w-full h-10 pl-9 pr-3 text-sm bg-nexus-bg border border-nexus-border rounded-xl text-nexus-text placeholder:text-nexus-text-dim focus:outline-none focus:border-nexus-primary/60"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Account stats */}
              <div className="nexus-card p-5">
                <h3 className="text-sm font-bold text-nexus-text mb-4">Account Overview</h3>
                <div className="grid grid-cols-4 gap-4">
                  {[
                    { label: 'Portfolio Value', value: '$125,840' },
                    { label: 'Active Alerts', value: '3' },
                    { label: 'Strategies', value: '2' },
                    { label: 'AI Queries', value: '∞' },
                  ].map(s => (
                    <div key={s.label} className="bg-nexus-bg rounded-xl p-3 border border-nexus-border">
                      <p className="text-[10px] text-nexus-text-dim uppercase tracking-wide">{s.label}</p>
                      <p className="text-xl font-black text-nexus-primary mt-1">{s.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {activeSection === 'notifications' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="nexus-card p-6">
              <h2 className="text-base font-bold text-nexus-text mb-5">Notification Preferences</h2>
              <div className="space-y-4">
                {[
                  { key: 'priceAlerts', label: 'Price Alerts', desc: 'Notify when asset prices hit your defined thresholds' },
                  { key: 'portfolioUpdates', label: 'Portfolio Updates', desc: 'Real-time updates on your portfolio P&L changes' },
                  { key: 'newsDigest', label: 'News Digest', desc: 'Daily digest of top market-moving news' },
                  { key: 'weeklyReport', label: 'Weekly Report', desc: 'Summary of portfolio performance each Monday' },
                  { key: 'aiInsights', label: 'AI Insights', desc: 'Automated AI-generated market analysis and opportunities' },
                ].map(n => (
                  <div key={n.key} className="flex items-center justify-between p-4 rounded-xl bg-nexus-bg border border-nexus-border">
                    <div>
                      <p className="text-sm font-medium text-nexus-text">{n.label}</p>
                      <p className="text-xs text-nexus-text-dim mt-0.5">{n.desc}</p>
                    </div>
                    <button
                      onClick={() => setNotifs(prev => ({ ...prev, [n.key]: !prev[n.key as keyof typeof notifs] }))}
                      className={cn('w-12 h-6 rounded-full transition-all relative flex-shrink-0', (notifs as any)[n.key] ? 'bg-nexus-primary' : 'bg-nexus-border')}
                    >
                      <div className={cn('w-5 h-5 bg-white rounded-full absolute top-0.5 transition-all', (notifs as any)[n.key] ? 'left-6' : 'left-0.5')} />
                    </button>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeSection === 'preferences' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
              <div className="nexus-card p-6">
                <h2 className="text-base font-bold text-nexus-text mb-5">Display Preferences</h2>
                <div className="grid grid-cols-2 gap-5">
                  <div>
                    <label className="text-xs text-nexus-text-muted mb-1.5 block font-medium flex items-center gap-1.5"><DollarSign className="w-3.5 h-3.5" /> Default Currency</label>
                    <select value={user?.preferences.currency} onChange={e => updatePreferences({ currency: e.target.value })}
                      className="w-full h-10 px-3 text-sm bg-nexus-bg border border-nexus-border rounded-xl text-nexus-text focus:outline-none focus:border-nexus-primary/60">
                      {['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'INR'].map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-nexus-text-muted mb-1.5 block font-medium flex items-center gap-1.5"><Shield className="w-3.5 h-3.5" /> Risk Tolerance</label>
                    <select value={user?.preferences.riskLevel} onChange={e => updatePreferences({ riskLevel: e.target.value as any })}
                      className="w-full h-10 px-3 text-sm bg-nexus-bg border border-nexus-border rounded-xl text-nexus-text focus:outline-none focus:border-nexus-primary/60">
                      <option value="conservative">Conservative</option>
                      <option value="moderate">Moderate</option>
                      <option value="aggressive">Aggressive</option>
                    </select>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeSection === 'security' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="nexus-card p-6 space-y-5">
              <h2 className="text-base font-bold text-nexus-text">Security Settings</h2>
              <div className="space-y-3">
                {[
                  { title: 'Two-Factor Authentication', desc: 'Add an extra layer of security', status: 'disabled', action: 'Enable', color: 'text-nexus-accent' },
                  { title: 'Active Sessions', desc: '1 active session (this device)', status: 'active', action: 'Manage', color: 'text-nexus-up' },
                  { title: 'Login History', desc: 'View recent sign-in activity', action: 'View', color: 'text-nexus-primary' },
                ].map(item => (
                  <div key={item.title} className="flex items-center justify-between p-4 rounded-xl bg-nexus-bg border border-nexus-border">
                    <div className="flex items-center gap-3">
                      <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center', item.status === 'active' ? 'bg-nexus-up/15' : 'bg-nexus-border')}>
                        {item.status === 'active' ? <CheckCircle className="w-4 h-4 text-nexus-up" /> : <Shield className="w-4 h-4 text-nexus-text-dim" />}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-nexus-text">{item.title}</p>
                        <p className="text-xs text-nexus-text-dim">{item.desc}</p>
                      </div>
                    </div>
                    <button className={cn('text-xs font-medium px-3 py-1.5 rounded-lg border transition-all', item.color, 'bg-transparent border-current/30 hover:bg-current/10')}>
                      {item.action}
                    </button>
                  </div>
                ))}
              </div>
              <div className="p-4 rounded-xl bg-nexus-down/5 border border-nexus-down/20">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="w-4 h-4 text-nexus-down" />
                  <span className="text-sm font-bold text-nexus-down">Danger Zone</span>
                </div>
                <p className="text-xs text-nexus-text-dim mb-3">These actions are permanent and cannot be undone.</p>
                <button className="text-xs font-medium text-nexus-down border border-nexus-down/30 px-3 py-1.5 rounded-lg hover:bg-nexus-down/10 transition-all">
                  Delete Account
                </button>
              </div>
            </motion.div>
          )}

          {activeSection === 'api' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="nexus-card p-6 space-y-5">
              <h2 className="text-base font-bold text-nexus-text">API Keys</h2>
              <div className="space-y-4">
                {[
                  { name: 'Gemini AI API', key: process.env.NEXT_PUBLIC_GEMINI_KEY || 'AIzaSyB8WUFT****NCDj8k', status: 'active', desc: 'Powers AI Assistant and market analysis' },
                  { name: 'NEXUS Finance API', key: 'nxs_live_****8f3a', status: 'active', desc: 'Your personal API access token' },
                ].map(k => (
                  <div key={k.name} className="p-4 rounded-xl bg-nexus-bg border border-nexus-border">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-bold text-nexus-text">{k.name}</p>
                      <span className="text-[10px] bg-nexus-up/15 text-nexus-up px-2 py-0.5 rounded-full font-bold">ACTIVE</span>
                    </div>
                    <p className="text-xs text-nexus-text-dim mb-2">{k.desc}</p>
                    <code className="text-xs font-mono bg-nexus-card border border-nexus-border px-3 py-1.5 rounded-lg text-nexus-primary block">{k.key}</code>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeSection === 'billing' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
              <div className="nexus-card p-6">
                <h2 className="text-base font-bold text-nexus-text mb-4">Current Plan</h2>
                <div className={cn('p-4 rounded-xl border', user?.plan === 'pro' ? 'bg-nexus-primary/5 border-nexus-primary/30' : 'bg-nexus-bg border-nexus-border')}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-black text-nexus-text capitalize">{user?.plan} Plan</p>
                      <p className="text-sm text-nexus-text-dim">{user?.plan === 'pro' ? '$29/month · Renews Jan 15, 2027' : 'Free tier · No payment needed'}</p>
                    </div>
                    <button className="px-4 py-2 bg-nexus-primary text-nexus-bg rounded-xl text-sm font-bold hover:bg-nexus-primary/80 transition-all">
                      {user?.plan === 'free' ? 'Upgrade to Pro' : 'Manage Plan'}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Save button */}
          {['profile', 'notifications', 'preferences'].includes(activeSection) && (
            <div className="flex justify-end">
              <button onClick={handleSave} disabled={saving}
                className="flex items-center gap-2 px-6 py-2.5 bg-nexus-primary text-nexus-bg rounded-xl text-sm font-bold hover:bg-nexus-primary/80 transition-all disabled:opacity-60">
                {saving ? <><span className="w-4 h-4 border-2 border-nexus-bg/30 border-t-nexus-bg rounded-full animate-spin" /> Saving...</>
                : <><Save className="w-4 h-4" /> Save Changes</>}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

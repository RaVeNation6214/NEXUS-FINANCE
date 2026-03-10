'use client';

import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, TrendingUp, Briefcase, FlaskConical,
  Bot, Bell, Settings, ChevronLeft, ChevronRight, Zap,
  Activity, Globe, SlidersHorizontal, Star, Newspaper, LogOut,
  Brain, Building2, Target, Waves, Map, Users, Cpu
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { useAppStore } from '@/lib/store';
import { useAuthStore } from '@/lib/auth-store';

const navGroups = [
  {
    label: 'Overview',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/markets', label: 'Markets', icon: Globe },
      { href: '/news', label: 'News', icon: Newspaper },
    ],
  },
  {
    label: 'Trading',
    items: [
      { href: '/assets', label: 'Assets', icon: TrendingUp },
      { href: '/screener', label: 'Screener', icon: SlidersHorizontal },
      { href: '/watchlist', label: 'Watchlist', icon: Star },
      { href: '/trading-intelligence', label: 'AI Signals', icon: Brain },
      { href: '/bots', label: 'Trading Bots', icon: Cpu },
    ],
  },
  {
    label: 'Portfolio',
    items: [
      { href: '/portfolio', label: 'Portfolio', icon: Briefcase },
      { href: '/strategy-lab', label: 'Strategy Lab', icon: FlaskConical },
      { href: '/alerts', label: 'Alerts', icon: Bell },
      { href: '/hedge-fund', label: 'Hedge Fund Sim', icon: Building2 },
    ],
  },
  {
    label: 'Research',
    items: [
      { href: '/options', label: 'Options', icon: Target },
      { href: '/whale-tracker', label: 'Whale Tracker', icon: Waves },
      { href: '/macro', label: 'Macro Dashboard', icon: Map },
      { href: '/social', label: 'Social Trading', icon: Users },
    ],
  },
  {
    label: 'Tools',
    items: [
      { href: '/ai-assistant', label: 'AI Assistant', icon: Bot },
      { href: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const { alerts } = useAppStore();
  const { user, logout } = useAuthStore();
  const activeAlerts = alerts.filter(a => a.active).length;

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const initials = user?.name
    ? user.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'N';

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 72 : 240 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      className="relative flex flex-col h-full bg-nexus-surface border-r border-nexus-border overflow-hidden"
    >
      {/* Logo */}
      <div className="flex items-center h-16 px-4 border-b border-nexus-border flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-nexus-primary/30 to-nexus-secondary/30 border border-nexus-primary/40 flex items-center justify-center">
            <Zap className="w-5 h-5 text-nexus-primary" />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <span className="text-base font-bold bg-gradient-to-r from-nexus-primary to-nexus-secondary bg-clip-text text-transparent whitespace-nowrap">
                  NEXUS
                </span>
                <span className="text-base font-bold text-nexus-text whitespace-nowrap"> Finance</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-3 px-2 overflow-y-auto space-y-4">
        {navGroups.map(({ label, items }) => (
          <div key={label}>
            <AnimatePresence>
              {!collapsed && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-[10px] font-bold uppercase tracking-widest text-nexus-text-dim px-3 mb-1"
                >
                  {label}
                </motion.p>
              )}
            </AnimatePresence>
            <div className="space-y-0.5">
              {items.map(({ href, label: itemLabel, icon: Icon }) => {
                const isActive = pathname === href || pathname.startsWith(href + '/');
                const isAlerts = href === '/alerts';

                return (
                  <Link key={href} href={href}>
                    <motion.div
                      whileHover={{ x: collapsed ? 0 : 4 }}
                      whileTap={{ scale: 0.97 }}
                      className={cn(
                        'relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 cursor-pointer group',
                        isActive
                          ? 'bg-nexus-primary/15 text-nexus-primary border border-nexus-primary/30'
                          : 'text-nexus-text-muted hover:bg-nexus-border/50 hover:text-nexus-text border border-transparent'
                      )}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="activeIndicator"
                          className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-nexus-primary rounded-full"
                        />
                      )}
                      <Icon className={cn('flex-shrink-0 w-4.5 h-4.5', isActive ? 'text-nexus-primary' : '')} style={{ width: 18, height: 18 }} />
                      <AnimatePresence>
                        {!collapsed && (
                          <motion.span
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="text-sm font-medium whitespace-nowrap"
                          >
                            {itemLabel}
                          </motion.span>
                        )}
                      </AnimatePresence>
                      {isAlerts && activeAlerts > 0 && (
                        <span className={cn(
                          'flex-shrink-0 text-xs font-bold rounded-full bg-nexus-primary text-nexus-bg px-1.5 py-0.5 leading-none',
                          collapsed ? 'absolute top-1 right-1 text-[10px]' : 'ml-auto'
                        )}>
                          {activeAlerts}
                        </span>
                      )}
                    </motion.div>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Market Status */}
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mx-2 mb-2 p-3 rounded-xl bg-nexus-card border border-nexus-border"
          >
            <div className="flex items-center gap-2 mb-2">
              <Activity className="w-3.5 h-3.5 text-nexus-up" />
              <span className="text-xs font-medium text-nexus-text">Market Status</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-nexus-up animate-pulse" />
              <span className="text-xs text-nexus-up font-medium">NYSE Open</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="w-2 h-2 rounded-full bg-nexus-up animate-pulse" />
              <span className="text-xs text-nexus-up font-medium">Crypto 24/7</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* User profile + logout */}
      <div className="px-2 pb-2 border-t border-nexus-border pt-2">
        <div className={cn('flex items-center gap-2 px-2 py-2 rounded-xl', collapsed ? 'justify-center' : '')}>
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-nexus-primary to-nexus-secondary flex items-center justify-center text-nexus-bg text-xs font-bold">
            {initials}
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 min-w-0"
              >
                <p className="text-xs font-semibold text-nexus-text truncate">{user?.name ?? 'User'}</p>
                <p className="text-[10px] text-nexus-text-dim truncate">{user?.plan ?? 'free'} plan</p>
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {!collapsed && (
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={handleLogout}
                className="flex-shrink-0 p-1.5 rounded-lg text-nexus-text-dim hover:text-nexus-down hover:bg-nexus-down/10 transition-colors"
                title="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Collapse Button */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-nexus-text-dim hover:text-nexus-text hover:bg-nexus-border/50 transition-colors mt-1"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4" />
              <span className="text-xs">Collapse</span>
            </>
          )}
        </button>
      </div>
    </motion.aside>
  );
}

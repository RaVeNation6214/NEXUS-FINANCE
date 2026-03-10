'use client';

import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Search, Bell, RefreshCw, LogOut, User } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useAppStore } from '@/lib/store';
import { useAuthStore } from '@/lib/auth-store';
import { usePrices } from '@/lib/use-market-data';

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/markets': 'Markets',
  '/news': 'News & Analysis',
  '/assets': 'Assets',
  '/screener': 'Screener',
  '/watchlist': 'Watchlist',
  '/portfolio': 'Portfolio',
  '/strategy-lab': 'Strategy Lab',
  '/alerts': 'Alerts',
  '/ai-assistant': 'AI Assistant',
  '/settings': 'Settings',
  '/trading-intelligence': 'AI Trading Intelligence',
  '/hedge-fund': 'Hedge Fund Simulator',
  '/options': 'Options Strategy Generator',
  '/whale-tracker': 'Whale Tracker',
  '/macro': 'Global Macro Dashboard',
  '/social': 'Social Trading',
  '/bots': 'Trading Bots',
};

// Fallback prices while live data loads
const TICKER_SYMBOLS = [
  { apiKey: 'BTC-USD', display: 'BTC' },
  { apiKey: 'ETH-USD', display: 'ETH' },
  { apiKey: 'AAPL', display: 'AAPL' },
  { apiKey: 'SPY', display: 'SPY' },
  { apiKey: 'NVDA', display: 'NVDA' },
  { apiKey: 'GC=F', display: 'GOLD' },
  { apiKey: 'TSLA', display: 'TSLA' },
  { apiKey: 'MSFT', display: 'MSFT' },
];

const FALLBACK_PRICES: Record<string, { price: number; changePct: number }> = {
  'BTC-USD': { price: 67842, changePct: 1.87 },
  'ETH-USD': { price: 3521, changePct: -1.18 },
  'AAPL': { price: 213.49, changePct: 1.53 },
  'SPY': { price: 548.92, changePct: 0.59 },
  'NVDA': { price: 131.38, changePct: -1.80 },
  'GC=F': { price: 2384.50, changePct: 0.52 },
  'TSLA': { price: 248.50, changePct: -2.09 },
  'MSFT': { price: 446.35, changePct: 1.32 },
};

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const title = PAGE_TITLES[pathname] ?? 'NEXUS Finance';
  const [search, setSearch] = useState('');
  const [time, setTime] = useState(new Date());
  const [showUserMenu, setShowUserMenu] = useState(false);
  const { alerts } = useAppStore();
  const { user, logout } = useAuthStore();
  const livePrices = usePrices(60_000);
  const unreadAlerts = alerts.filter(a => a.active).length;

  const tickerData = TICKER_SYMBOLS.map(({ apiKey, display }) => {
    const live = livePrices[apiKey];
    const fallback = FALLBACK_PRICES[apiKey];
    return {
      symbol: display,
      price: live?.price ?? fallback?.price ?? 0,
      changePct: live?.changePct ?? fallback?.changePct ?? 0,
      isLive: !!live,
    };
  });

  const initials = user?.name
    ? user.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'N';

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex-shrink-0">
      {/* Ticker Bar */}
      <div className="h-8 bg-nexus-bg border-b border-nexus-border overflow-hidden flex items-center">
        <div className="flex items-center gap-1 px-3 border-r border-nexus-border flex-shrink-0">
          <span className="text-[10px] font-bold text-nexus-primary uppercase tracking-widest">Live</span>
          <span className="w-1.5 h-1.5 rounded-full bg-nexus-up animate-pulse" />
        </div>
        <div className="flex-1 overflow-hidden">
          <motion.div
            className="flex items-center gap-6 px-4"
            animate={{ x: ['0%', '-50%'] }}
            transition={{ duration: 35, ease: 'linear', repeat: Infinity }}
          >
            {[...tickerData, ...tickerData].map((item, idx) => (
              <div key={idx} className="flex items-center gap-2 flex-shrink-0">
                <span className="text-[11px] font-bold text-nexus-text-muted">{item.symbol}</span>
                <span className="text-[11px] font-mono text-nexus-text">
                  {formatCurrency(item.price)}
                </span>
                <span className={`text-[11px] font-medium ${item.changePct >= 0 ? 'text-nexus-up' : 'text-nexus-down'}`}>
                  {item.changePct >= 0 ? '▲' : '▼'} {Math.abs(item.changePct).toFixed(2)}%
                </span>
              </div>
            ))}
          </motion.div>
        </div>
      </div>

      {/* Main Header */}
      <header className="h-14 px-6 flex items-center justify-between bg-nexus-surface border-b border-nexus-border">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-bold text-nexus-text">{title}</h1>
          <span className="text-xs text-nexus-text-dim font-mono">
            {time.toLocaleTimeString('en-US', { hour12: false })} UTC
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-nexus-text-dim" />
            <input
              type="text"
              placeholder="Search assets..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 pl-8 pr-4 text-sm bg-nexus-card border border-nexus-border rounded-lg text-nexus-text placeholder:text-nexus-text-dim focus:outline-none focus:border-nexus-primary/50 transition-colors w-48"
            />
          </div>

          {/* Refresh */}
          <button className="flex items-center gap-1.5 h-8 px-3 text-xs text-nexus-text-muted hover:text-nexus-text bg-nexus-card border border-nexus-border rounded-lg hover:border-nexus-border-light transition-colors">
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>

          {/* Alerts */}
          <button className="relative h-8 w-8 flex items-center justify-center bg-nexus-card border border-nexus-border rounded-lg hover:border-nexus-border-light transition-colors">
            <Bell className="w-4 h-4 text-nexus-text-muted" />
            {unreadAlerts > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-nexus-primary text-nexus-bg text-[9px] font-bold rounded-full flex items-center justify-center">
                {unreadAlerts}
              </span>
            )}
          </button>

          {/* User menu */}
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 h-8 px-2 rounded-lg hover:bg-nexus-border/50 transition-colors"
            >
              <div className="h-7 w-7 rounded-full bg-gradient-to-br from-nexus-primary to-nexus-secondary flex items-center justify-center text-nexus-bg text-xs font-bold">
                {initials}
              </div>
              <span className="text-xs font-medium text-nexus-text hidden sm:block max-w-24 truncate">
                {user?.name ?? 'User'}
              </span>
            </button>

            {showUserMenu && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className="absolute right-0 top-full mt-1 w-52 bg-nexus-surface border border-nexus-border rounded-xl shadow-xl z-50 overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-nexus-border">
                  <p className="text-sm font-semibold text-nexus-text">{user?.name ?? 'User'}</p>
                  <p className="text-xs text-nexus-text-dim">{user?.email ?? ''}</p>
                  <span className="inline-block mt-1 text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-nexus-primary/20 text-nexus-primary">
                    {user?.plan ?? 'free'} plan
                  </span>
                </div>
                <button
                  onClick={() => { setShowUserMenu(false); router.push('/settings'); }}
                  className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-nexus-text-muted hover:bg-nexus-border/50 hover:text-nexus-text transition-colors"
                >
                  <User className="w-4 h-4" /> Settings
                </button>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-nexus-down hover:bg-nexus-down/10 transition-colors"
                >
                  <LogOut className="w-4 h-4" /> Sign out
                </button>
              </motion.div>
            )}
          </div>
        </div>
      </header>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Plus, Trash2, TrendingUp, TrendingDown, Bell, Eye, Search } from 'lucide-react';
import { useUserData } from '@/lib/user-data-store';
import { MARKET_ASSETS, generateCandles } from '@/lib/mock-data';
import { formatCurrency, formatPercent, cn } from '@/lib/utils';
import { LineChart, Line, ResponsiveContainer, Tooltip } from 'recharts';
import toast from 'react-hot-toast';
import BarChartComponent from '@/components/charts/BarChart';
import AllocationChart from '@/components/charts/AllocationChart';

function MiniSparkline({ symbol, changePct }: { symbol: string; changePct: number }) {
  const candles = generateCandles(100, 30, 0.02, changePct > 0 ? 0.002 : -0.002);
  const data = candles.map(c => ({ v: c.close }));
  const isUp = changePct >= 0;
  return (
    <ResponsiveContainer width={80} height={32}>
      <LineChart data={data}>
        <Line type="monotone" dataKey="v" stroke={isUp ? '#00ff88' : '#ff3366'} strokeWidth={1.5} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export default function WatchlistPage() {
  const { watchlist, addToWatchlist, removeFromWatchlist } = useUserData();
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [addSearch, setAddSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('All');

  const watchedAssets = MARKET_ASSETS.filter(a => watchlist.includes(a.symbol));
  const searchResults = MARKET_ASSETS.filter(a =>
    !watchlist.includes(a.symbol) && (
      a.symbol.toLowerCase().includes(addSearch.toLowerCase()) ||
      a.name.toLowerCase().includes(addSearch.toLowerCase())
    )
  ).slice(0, 8);

  const filtered = watchedAssets.filter(a =>
    !search || a.symbol.toLowerCase().includes(search.toLowerCase()) || a.name.toLowerCase().includes(search.toLowerCase())
  );

  const groups = ['All', 'Stocks', 'Crypto', 'Forex', 'Commodities'];
  const groupFiltered = filtered.filter(a =>
    selectedGroup === 'All' ||
    (selectedGroup === 'Stocks' && a.type === 'stock') ||
    (selectedGroup === 'Crypto' && a.type === 'crypto') ||
    (selectedGroup === 'Forex' && a.type === 'forex') ||
    (selectedGroup === 'Commodities' && a.type === 'commodity')
  );

  const totalValue = watchedAssets.reduce((sum, a) => sum + a.price, 0);
  const avgChange = watchedAssets.reduce((sum, a) => sum + a.changePct, 0) / (watchedAssets.length || 1);
  const gainers = watchedAssets.filter(a => a.changePct > 0).length;

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-nexus-text">Watchlist</h1>
          <p className="text-sm text-nexus-text-dim mt-1">{watchlist.length} assets being tracked</p>
        </div>
        <button onClick={() => setShowAdd(!showAdd)}
          className="flex items-center gap-2 px-4 py-2 bg-nexus-primary/15 text-nexus-primary border border-nexus-primary/30 rounded-xl text-sm font-medium hover:bg-nexus-primary/25 transition-all">
          <Plus className="w-4 h-4" /> Add Asset
        </button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Watching', value: String(watchlist.length), sub: 'total assets' },
          { label: 'Avg Change', value: `${avgChange >= 0 ? '+' : ''}${avgChange.toFixed(2)}%`, sub: 'today', color: avgChange >= 0 ? 'text-nexus-up' : 'text-nexus-down' },
          { label: 'Gainers', value: `${gainers}/${watchedAssets.length}`, sub: 'up today', color: 'text-nexus-up' },
          { label: 'Best Today', value: watchedAssets.length ? `+${Math.max(...watchedAssets.map(a => a.changePct)).toFixed(2)}%` : '—', sub: watchedAssets.length ? watchedAssets.reduce((b, a) => a.changePct > b.changePct ? a : b, watchedAssets[0]).symbol : '—', color: 'text-nexus-up' },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="nexus-card px-5 py-4">
            <p className="text-[10px] text-nexus-text-dim uppercase tracking-wide">{s.label}</p>
            <p className={`text-2xl font-black mt-1 ${s.color || 'text-nexus-text'}`}>{s.value}</p>
            <p className="text-xs text-nexus-text-dim mt-0.5">{s.sub}</p>
          </motion.div>
        ))}
      </div>

      {/* Add Search Dropdown */}
      <AnimatePresence>
        {showAdd && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="nexus-card p-4">
            <h3 className="text-sm font-bold text-nexus-text mb-3">Add to Watchlist</h3>
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-nexus-text-dim" />
              <input type="text" placeholder="Search assets..." value={addSearch} onChange={e => setAddSearch(e.target.value)}
                className="w-full h-9 pl-9 pr-4 text-sm bg-nexus-bg border border-nexus-border rounded-xl text-nexus-text placeholder:text-nexus-text-dim focus:outline-none focus:border-nexus-primary/50" />
            </div>
            <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto">
              {(addSearch ? searchResults : MARKET_ASSETS.filter(a => !watchlist.includes(a.symbol)).slice(0, 12)).map(a => (
                <button key={a.symbol} onClick={() => { addToWatchlist(a.symbol); toast.success(`${a.symbol} added`); }}
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-nexus-border/40 transition-all text-left border border-nexus-border/50 hover:border-nexus-primary/30">
                  <div className="flex items-center gap-2">
                    <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-bold', {
                      'bg-nexus-primary/15 text-nexus-primary': a.type === 'stock',
                      'bg-nexus-secondary/15 text-nexus-secondary': a.type === 'crypto',
                    })}>{a.symbol.slice(0, 2)}</div>
                    <div>
                      <p className="text-xs font-bold text-nexus-text">{a.symbol.split('-')[0]}</p>
                      <p className="text-[10px] text-nexus-text-dim truncate max-w-[80px]">{a.name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-mono text-nexus-text">{formatCurrency(a.price)}</p>
                    <span className={`text-[10px] ${a.changePct >= 0 ? 'text-nexus-up' : 'text-nexus-down'}`}>{formatPercent(a.changePct)}</span>
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-3 gap-6">
        {/* Main list */}
        <div className="col-span-2 space-y-4">
          {/* Filter tabs */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-nexus-text-dim" />
              <input type="text" placeholder="Filter watchlist..." value={search} onChange={e => setSearch(e.target.value)}
                className="w-full h-8 pl-8 pr-3 text-xs bg-nexus-card border border-nexus-border rounded-xl text-nexus-text placeholder:text-nexus-text-dim focus:outline-none focus:border-nexus-primary/50" />
            </div>
            <div className="flex gap-1">
              {groups.map(g => (
                <button key={g} onClick={() => setSelectedGroup(g)}
                  className={cn('text-xs px-2.5 py-1 rounded-lg transition-all', selectedGroup === g ? 'bg-nexus-primary/15 text-nexus-primary border border-nexus-primary/30' : 'text-nexus-text-dim hover:text-nexus-text bg-nexus-card border border-nexus-border')}>
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="nexus-card overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-nexus-border">
                  {['Asset', 'Price', 'Change', '7D', 'Volume', ''].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-medium text-nexus-text-dim uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {groupFiltered.map((asset, i) => (
                  <motion.tr key={asset.symbol} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}
                    className="border-b border-nexus-border/40 hover:bg-nexus-border/15 transition-colors group">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center text-[10px] font-bold flex-shrink-0', {
                          'bg-nexus-primary/15 text-nexus-primary': asset.type === 'stock',
                          'bg-nexus-secondary/15 text-nexus-secondary': asset.type === 'crypto',
                          'bg-nexus-accent/15 text-nexus-accent': asset.type === 'forex',
                          'bg-orange-500/15 text-orange-400': asset.type === 'commodity',
                        })}>{asset.symbol.slice(0, 2)}</div>
                        <div>
                          <p className="text-sm font-bold text-nexus-text">{asset.symbol.split('-')[0].split('/')[0]}</p>
                          <p className="text-[11px] text-nexus-text-dim truncate max-w-[100px]">{asset.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm font-bold font-mono text-nexus-text">{formatCurrency(asset.price)}</td>
                    <td className="px-4 py-3">
                      <div className={cn('flex items-center gap-1 text-sm font-bold', asset.changePct >= 0 ? 'text-nexus-up' : 'text-nexus-down')}>
                        {asset.changePct >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                        {formatPercent(asset.changePct)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <MiniSparkline symbol={asset.symbol} changePct={asset.changePct} />
                    </td>
                    <td className="px-4 py-3 text-xs text-nexus-text-muted font-mono">{asset.volume > 0 ? `${(asset.volume / 1e6).toFixed(1)}M` : '—'}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => { removeFromWatchlist(asset.symbol); toast.success(`Removed ${asset.symbol}`); }}
                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-nexus-down/15 text-nexus-text-dim hover:text-nexus-down transition-all">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
            {groupFiltered.length === 0 && (
              <div className="text-center py-12">
                <Star className="w-8 h-8 mx-auto text-nexus-text-dim opacity-30 mb-2" />
                <p className="text-sm text-nexus-text-dim">No assets in watchlist. Add some!</p>
              </div>
            )}
          </div>
        </div>

        {/* Right sidebar */}
        <div className="space-y-4">
          <div className="nexus-card p-5">
            <h3 className="text-sm font-bold text-nexus-text mb-4">Watchlist Breakdown</h3>
            <AllocationChart
              data={[
                { name: 'Stocks', value: watchedAssets.filter(a => a.type === 'stock').length },
                { name: 'Crypto', value: watchedAssets.filter(a => a.type === 'crypto').length },
                { name: 'Forex', value: watchedAssets.filter(a => a.type === 'forex').length },
                { name: 'Commodities', value: watchedAssets.filter(a => a.type === 'commodity').length },
              ].filter(d => d.value > 0)}
              height={180} innerRadius={50}
            />
          </div>

          <div className="nexus-card p-5">
            <h3 className="text-sm font-bold text-nexus-text mb-4">Performance</h3>
            <BarChartComponent data={groupFiltered.slice(0, 8).map(a => ({ name: a.symbol.split('-')[0].split('/')[0], value: a.changePct }))} height={180} />
          </div>

          <div className="nexus-card p-5">
            <h3 className="text-sm font-bold text-nexus-text mb-4">Top Movers</h3>
            <div className="space-y-2">
              {[...watchedAssets].sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct)).slice(0, 5).map(a => (
                <div key={a.symbol} className="flex items-center justify-between py-1.5">
                  <span className="text-sm font-medium text-nexus-text">{a.symbol.split('-')[0]}</span>
                  <span className={cn('text-sm font-bold', a.changePct >= 0 ? 'text-nexus-up' : 'text-nexus-down')}>{formatPercent(a.changePct)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

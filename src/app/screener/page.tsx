'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Filter, Search, SlidersHorizontal, Download, TrendingUp, TrendingDown, RotateCcw, Zap } from 'lucide-react';
import { MARKET_ASSETS } from '@/lib/mock-data';
import { formatCurrency, formatPercent, formatVolume, cn } from '@/lib/utils';
import BarChartComponent from '@/components/charts/BarChart';

const SCREENER_DATA = MARKET_ASSETS.map(a => ({
  ...a,
  peRatio: a.type === 'stock' ? parseFloat((10 + Math.random() * 40).toFixed(1)) : null,
  pbRatio: a.type === 'stock' ? parseFloat((1 + Math.random() * 8).toFixed(2)) : null,
  dividendYield: a.type === 'stock' ? parseFloat((Math.random() * 4).toFixed(2)) : null,
  rsi: parseFloat((30 + Math.random() * 50).toFixed(1)),
  beta: a.type === 'stock' ? parseFloat((0.5 + Math.random() * 1.5).toFixed(2)) : null,
  eps: a.type === 'stock' ? parseFloat((1 + Math.random() * 15).toFixed(2)) : null,
  fiftyTwoWeekHigh: a.price * (1 + Math.random() * 0.4),
  fiftyTwoWeekLow: a.price * (0.6 + Math.random() * 0.2),
  avgVolume: a.volume * (0.8 + Math.random() * 0.4),
  relativeVolume: parseFloat((0.5 + Math.random() * 2).toFixed(2)),
}));

interface Filter {
  priceMin: string; priceMax: string;
  changeMin: string; changeMax: string;
  volumeMin: string;
  rsiMin: string; rsiMax: string;
  type: string;
  sector: string;
}

const PRESET_SCREENS = [
  { name: 'Momentum Breakout', desc: 'RSI 60-80, Change > 1%', filters: { rsiMin: '60', rsiMax: '80', changeMin: '1', changeMax: '99', priceMin: '', priceMax: '', volumeMin: '', type: 'stock', sector: '' } },
  { name: 'Oversold Bounce', desc: 'RSI < 35, Recent dip', filters: { rsiMin: '0', rsiMax: '35', changeMin: '-99', changeMax: '0', priceMin: '', priceMax: '', volumeMin: '', type: '', sector: '' } },
  { name: 'High Volume Movers', desc: 'Volume > avg, Big move', filters: { rsiMin: '', rsiMax: '', changeMin: '1', changeMax: '99', priceMin: '', priceMax: '', volumeMin: '10000000', type: '', sector: '' } },
  { name: 'Tech Sector Leaders', desc: 'Technology stocks only', filters: { rsiMin: '', rsiMax: '', changeMin: '', changeMax: '', priceMin: '', priceMax: '', volumeMin: '', type: 'stock', sector: 'Technology' } },
  { name: 'Crypto Gainers', desc: 'Crypto up today', filters: { rsiMin: '', rsiMax: '', changeMin: '0', changeMax: '99', priceMin: '', priceMax: '', volumeMin: '', type: 'crypto', sector: '' } },
];

export default function ScreenerPage() {
  const [filters, setFilters] = useState<Filter>({ priceMin: '', priceMax: '', changeMin: '', changeMax: '', volumeMin: '', rsiMin: '', rsiMax: '', type: '', sector: '' });
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(true);
  const [sortKey, setSortKey] = useState<string>('marketCap');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [columns, setColumns] = useState(['symbol', 'name', 'price', 'changePct', 'rsi', 'volume', 'peRatio', 'beta', 'dividendYield', 'relativeVolume']);

  const filtered = useMemo(() => {
    return SCREENER_DATA.filter(a => {
      if (search && !a.symbol.toLowerCase().includes(search.toLowerCase()) && !a.name.toLowerCase().includes(search.toLowerCase())) return false;
      if (filters.type && a.type !== filters.type) return false;
      if (filters.sector && a.sector !== filters.sector) return false;
      if (filters.priceMin && a.price < parseFloat(filters.priceMin)) return false;
      if (filters.priceMax && a.price > parseFloat(filters.priceMax)) return false;
      if (filters.changeMin && a.changePct < parseFloat(filters.changeMin)) return false;
      if (filters.changeMax && a.changePct > parseFloat(filters.changeMax)) return false;
      if (filters.volumeMin && a.volume < parseFloat(filters.volumeMin)) return false;
      if (filters.rsiMin && a.rsi < parseFloat(filters.rsiMin)) return false;
      if (filters.rsiMax && a.rsi > parseFloat(filters.rsiMax)) return false;
      return true;
    }).sort((a: any, b: any) => {
      const av = a[sortKey] ?? 0, bv = b[sortKey] ?? 0;
      return sortDir === 'desc' ? bv - av : av - bv;
    });
  }, [filters, search, sortKey, sortDir]);

  const setF = (k: keyof Filter, v: string) => setFilters(prev => ({ ...prev, [k]: v }));
  const reset = () => setFilters({ priceMin: '', priceMax: '', changeMin: '', changeMax: '', volumeMin: '', rsiMin: '', rsiMax: '', type: '', sector: '' });
  const applyPreset = (p: typeof PRESET_SCREENS[0]) => setFilters(prev => ({ ...prev, ...p.filters }));
  const toggleSort = (k: string) => { if (sortKey === k) setSortDir(d => d === 'desc' ? 'asc' : 'desc'); else { setSortKey(k); setSortDir('desc'); } };

  const getRSIColor = (r: number) => r > 70 ? 'text-nexus-down' : r < 30 ? 'text-nexus-up' : 'text-nexus-text';

  return (
    <div className="p-6 space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-nexus-text">Stock Screener</h1>
          <p className="text-sm text-nexus-text-dim mt-1">{filtered.length} results from {SCREENER_DATA.length} assets</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowFilters(!showFilters)} className={cn('flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-all', showFilters ? 'bg-nexus-primary/15 text-nexus-primary border-nexus-primary/30' : 'bg-nexus-card text-nexus-text-muted border-nexus-border hover:border-nexus-border-light')}>
            <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
          </button>
          <button onClick={reset} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs text-nexus-text-muted bg-nexus-card border border-nexus-border hover:border-nexus-border-light transition-all">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs text-nexus-text-muted bg-nexus-card border border-nexus-border hover:border-nexus-border-light transition-all">
            <Download className="w-3.5 h-3.5" /> Export
          </button>
        </div>
      </div>

      {/* Preset Screens */}
      <div className="flex gap-2 flex-wrap">
        <span className="text-xs text-nexus-text-dim self-center flex items-center gap-1"><Zap className="w-3 h-3 text-nexus-primary" /> Presets:</span>
        {PRESET_SCREENS.map(p => (
          <button key={p.name} onClick={() => applyPreset(p)}
            className="text-xs px-3 py-1.5 rounded-xl bg-nexus-card border border-nexus-border hover:border-nexus-primary/40 hover:text-nexus-primary text-nexus-text-muted transition-all"
            title={p.desc}
          >{p.name}</button>
        ))}
      </div>

      <div className="flex gap-5">
        {/* Filters Panel */}
        {showFilters && (
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="w-56 flex-shrink-0 nexus-card p-4 h-fit space-y-4 sticky top-0">
            <h3 className="text-sm font-bold text-nexus-text flex items-center gap-2"><Filter className="w-4 h-4 text-nexus-primary" /> Filters</h3>

            <div>
              <label className="text-xs text-nexus-text-dim mb-1.5 block">Asset Type</label>
              <select value={filters.type} onChange={e => setF('type', e.target.value)} className="w-full h-8 px-2 text-xs bg-nexus-bg border border-nexus-border rounded-lg text-nexus-text focus:outline-none focus:border-nexus-primary/50">
                <option value="">All Types</option>
                <option value="stock">Stocks</option>
                <option value="crypto">Crypto</option>
                <option value="forex">Forex</option>
                <option value="commodity">Commodities</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-nexus-text-dim mb-1.5 block">Sector</label>
              <select value={filters.sector} onChange={e => setF('sector', e.target.value)} className="w-full h-8 px-2 text-xs bg-nexus-bg border border-nexus-border rounded-lg text-nexus-text focus:outline-none focus:border-nexus-primary/50">
                <option value="">All Sectors</option>
                <option value="Technology">Technology</option>
                <option value="Financials">Financials</option>
                <option value="Consumer Discretionary">Consumer Disc.</option>
                <option value="Communication Services">Communication</option>
              </select>
            </div>

            {[
              { label: 'Price Range ($)', k1: 'priceMin', k2: 'priceMax', p1: 'Min', p2: 'Max' },
              { label: '24h Change (%)', k1: 'changeMin', k2: 'changeMax', p1: '-10', p2: '+10' },
              { label: 'RSI Range', k1: 'rsiMin', k2: 'rsiMax', p1: '0', p2: '100' },
            ].map(f => (
              <div key={f.label}>
                <label className="text-xs text-nexus-text-dim mb-1.5 block">{f.label}</label>
                <div className="flex gap-1.5">
                  <input type="number" placeholder={f.p1} value={(filters as any)[f.k1]} onChange={e => setF(f.k1 as keyof Filter, e.target.value)} className="flex-1 h-8 px-2 text-xs bg-nexus-bg border border-nexus-border rounded-lg text-nexus-text placeholder:text-nexus-text-dim focus:outline-none focus:border-nexus-primary/50" />
                  <input type="number" placeholder={f.p2} value={(filters as any)[f.k2]} onChange={e => setF(f.k2 as keyof Filter, e.target.value)} className="flex-1 h-8 px-2 text-xs bg-nexus-bg border border-nexus-border rounded-lg text-nexus-text placeholder:text-nexus-text-dim focus:outline-none focus:border-nexus-primary/50" />
                </div>
              </div>
            ))}

            <div>
              <label className="text-xs text-nexus-text-dim mb-1.5 block">Min Volume</label>
              <input type="number" placeholder="e.g. 1000000" value={filters.volumeMin} onChange={e => setF('volumeMin', e.target.value)} className="w-full h-8 px-2 text-xs bg-nexus-bg border border-nexus-border rounded-lg text-nexus-text placeholder:text-nexus-text-dim focus:outline-none focus:border-nexus-primary/50" />
            </div>
          </motion.div>
        )}

        {/* Results */}
        <div className="flex-1 space-y-5">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-nexus-text-dim" />
            <input type="text" placeholder="Search by symbol or name..." value={search} onChange={e => setSearch(e.target.value)}
              className="w-full h-10 pl-10 pr-4 text-sm bg-nexus-card border border-nexus-border rounded-xl text-nexus-text placeholder:text-nexus-text-dim focus:outline-none focus:border-nexus-primary/50" />
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: 'Results', value: String(filtered.length) },
              { label: 'Gainers', value: String(filtered.filter(a => a.changePct > 0).length), color: 'text-nexus-up' },
              { label: 'Losers', value: String(filtered.filter(a => a.changePct < 0).length), color: 'text-nexus-down' },
              { label: 'Avg Change', value: `${(filtered.reduce((s, a) => s + a.changePct, 0) / (filtered.length || 1)).toFixed(2)}%`, color: filtered.reduce((s, a) => s + a.changePct, 0) >= 0 ? 'text-nexus-up' : 'text-nexus-down' },
            ].map(s => (
              <div key={s.label} className="nexus-card px-4 py-3">
                <p className="text-[10px] text-nexus-text-dim uppercase tracking-wide">{s.label}</p>
                <p className={`text-xl font-black mt-1 ${s.color || 'text-nexus-text'}`}>{s.value}</p>
              </div>
            ))}
          </div>

          {/* Distribution chart */}
          <div className="nexus-card p-4">
            <p className="text-xs text-nexus-text-muted font-medium mb-3">Change Distribution (filtered)</p>
            <BarChartComponent data={filtered.slice(0, 15).map(a => ({ name: a.symbol.split('/')[0].split('-')[0], value: a.changePct }))} height={120} />
          </div>

          {/* Table */}
          <div className="nexus-card p-5">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-nexus-border">
                    {[
                      { label: 'Symbol', k: 'symbol' },
                      { label: 'Price', k: 'price' },
                      { label: 'Change', k: 'changePct' },
                      { label: 'RSI', k: 'rsi' },
                      { label: 'Volume', k: 'volume' },
                      { label: 'Rel Vol', k: 'relativeVolume' },
                      { label: 'P/E', k: 'peRatio' },
                      { label: 'Beta', k: 'beta' },
                      { label: 'Div Yield', k: 'dividendYield' },
                    ].map(col => (
                      <th key={col.k} onClick={() => toggleSort(col.k)}
                        className="text-left pb-3 pr-4 text-xs font-medium text-nexus-text-dim uppercase tracking-wide cursor-pointer hover:text-nexus-text transition-colors">
                        {col.label} {sortKey === col.k && (sortDir === 'desc' ? '↓' : '↑')}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((a, i) => (
                    <motion.tr key={a.symbol} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                      className="border-b border-nexus-border/40 hover:bg-nexus-border/15 transition-colors cursor-pointer">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-bold', {
                            'bg-nexus-primary/15 text-nexus-primary': a.type === 'stock',
                            'bg-nexus-secondary/15 text-nexus-secondary': a.type === 'crypto',
                            'bg-nexus-accent/15 text-nexus-accent': a.type === 'forex',
                          })}>{a.symbol.slice(0, 2)}</div>
                          <div>
                            <p className="text-sm font-bold text-nexus-text">{a.symbol.split('-')[0].split('/')[0]}</p>
                            <p className="text-[10px] text-nexus-text-dim truncate max-w-[90px]">{a.name}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-sm font-bold font-mono text-nexus-text">{formatCurrency(a.price)}</td>
                      <td className="py-3 pr-4"><span className={a.changePct >= 0 ? 'nexus-badge-up' : 'nexus-badge-down'}>{formatPercent(a.changePct)}</span></td>
                      <td className={`py-3 pr-4 text-sm font-bold ${getRSIColor(a.rsi)}`}>{a.rsi.toFixed(1)}</td>
                      <td className="py-3 pr-4 text-sm text-nexus-text-muted font-mono">{formatVolume(a.volume)}</td>
                      <td className={`py-3 pr-4 text-sm font-bold ${a.relativeVolume > 1.5 ? 'text-nexus-up' : 'text-nexus-text-muted'}`}>{a.relativeVolume.toFixed(2)}x</td>
                      <td className="py-3 pr-4 text-sm text-nexus-text-muted">{a.peRatio != null ? a.peRatio : '—'}</td>
                      <td className="py-3 pr-4 text-sm text-nexus-text-muted">{a.beta != null ? a.beta : '—'}</td>
                      <td className="py-3 text-sm text-nexus-text-muted">{a.dividendYield != null ? `${a.dividendYield}%` : '—'}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 && (
                <div className="text-center py-12 text-nexus-text-dim">
                  <Filter className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p>No assets match your filters. Try adjusting the criteria.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

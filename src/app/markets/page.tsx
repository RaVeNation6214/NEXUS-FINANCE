'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, TrendingDown, Activity, BarChart3, Globe, Bitcoin, DollarSign, Layers, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { getMarketOverview } from '@/lib/mock-data';
import { formatCurrency, formatPercent, formatVolume, cn } from '@/lib/utils';
import { useMarketAssets, usePrices } from '@/lib/use-market-data';
import { Asset } from '@/types';
import HeatmapChart from '@/components/charts/HeatmapChart';
import BarChartComponent from '@/components/charts/BarChart';
import AllocationChart from '@/components/charts/AllocationChart';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, AreaChart, Area,
} from 'recharts';

const TABS = [
  { key: 'overview', label: 'Overview', icon: Globe },
  { key: 'stocks', label: 'Stocks', icon: BarChart3 },
  { key: 'crypto', label: 'Crypto', icon: Bitcoin },
  { key: 'forex', label: 'Forex', icon: DollarSign },
  { key: 'commodities', label: 'Commodities', icon: Layers },
];

function AssetTable({ assets }: { assets: Asset[] }) {
  const [sortKey, setSortKey] = useState<'price' | 'changePct' | 'volume' | 'marketCap'>('marketCap');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const sorted = [...assets].sort((a, b) => {
    const av = (a as any)[sortKey] ?? 0;
    const bv = (b as any)[sortKey] ?? 0;
    return sortDir === 'desc' ? bv - av : av - bv;
  });

  const toggleSort = (key: typeof sortKey) => {
    if (sortKey === key) setSortDir(d => d === 'desc' ? 'asc' : 'desc');
    else { setSortKey(key); setSortDir('desc'); }
  };

  const SortHeader = ({ label, k }: { label: string; k: typeof sortKey }) => (
    <th
      onClick={() => toggleSort(k)}
      className="text-left pb-3 pr-4 text-xs font-medium text-nexus-text-dim uppercase tracking-wide cursor-pointer hover:text-nexus-text transition-colors"
    >
      {label} {sortKey === k && (sortDir === 'desc' ? '↓' : '↑')}
    </th>
  );

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-nexus-border">
            <th className="text-left pb-3 pr-4 text-xs font-medium text-nexus-text-dim uppercase tracking-wide">#</th>
            <th className="text-left pb-3 pr-4 text-xs font-medium text-nexus-text-dim uppercase tracking-wide">Asset</th>
            <SortHeader label="Price" k="price" />
            <SortHeader label="24h Change" k="changePct" />
            <SortHeader label="Volume" k="volume" />
            <SortHeader label="Mkt Cap" k="marketCap" />
            <th className="text-left pb-3 text-xs font-medium text-nexus-text-dim uppercase tracking-wide">7D Chart</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((asset, i) => (
            <motion.tr
              key={asset.symbol}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="border-b border-nexus-border/40 hover:bg-nexus-border/15 transition-colors cursor-pointer"
            >
              <td className="py-3 pr-4 text-sm text-nexus-text-dim">{i + 1}</td>
              <td className="py-3 pr-4">
                <div className="flex items-center gap-3">
                  <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0', {
                    'bg-nexus-primary/15 text-nexus-primary': asset.type === 'stock',
                    'bg-nexus-secondary/15 text-nexus-secondary': asset.type === 'crypto',
                    'bg-nexus-accent/15 text-nexus-accent': asset.type === 'forex',
                    'bg-orange-500/15 text-orange-400': asset.type === 'commodity',
                  })}>{asset.symbol.slice(0, 2)}</div>
                  <div>
                    <p className="text-sm font-bold text-nexus-text">{asset.symbol.split('/')[0].split('-')[0]}</p>
                    <p className="text-[11px] text-nexus-text-dim truncate max-w-[120px]">{asset.name}</p>
                  </div>
                </div>
              </td>
              <td className="py-3 pr-4 text-sm font-bold font-mono text-nexus-text">{formatCurrency(asset.price)}</td>
              <td className="py-3 pr-4">
                <div className={cn('flex items-center gap-1 text-sm font-bold', asset.changePct >= 0 ? 'text-nexus-up' : 'text-nexus-down')}>
                  {asset.changePct >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                  {formatPercent(asset.changePct)}
                </div>
              </td>
              <td className="py-3 pr-4 text-sm text-nexus-text-muted font-mono">{formatVolume(asset.volume)}</td>
              <td className="py-3 pr-4 text-sm text-nexus-text-muted font-mono">{asset.marketCap > 0 ? formatVolume(asset.marketCap) : '—'}</td>
              <td className="py-3">
                <div className="w-24 h-8 flex items-end gap-px">
                  {Array.from({ length: 14 }, (_, j) => {
                    const v = 30 + Math.random() * 70;
                    const isUp = asset.changePct >= 0;
                    return <div key={j} className="flex-1 rounded-sm" style={{ height: `${v}%`, background: isUp ? '#00ff8840' : '#ff336640' }} />;
                  })}
                </div>
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function MarketsPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const { assets, loading, error, lastUpdated, refresh } = useMarketAssets();

  // Derive live overview from real asset prices
  const overview = {
    ...getMarketOverview(),
    topGainers: [...assets].filter(a => a.type === 'stock').sort((a, b) => b.changePct - a.changePct).slice(0, 5),
    topLosers: [...assets].filter(a => a.type === 'stock').sort((a, b) => a.changePct - b.changePct).slice(0, 5),
  };

  // Live index prices from price map
  const prices = usePrices();
  const liveIndices = overview.indices.map(idx => {
    const p = prices[idx.symbol] ?? prices[`^${idx.symbol}`];
    if (!p) return idx;
    return { ...idx, value: p.price, change: p.change, changePct: p.changePct };
  });

  const stocks = assets.filter(a => a.type === 'stock');
  const crypto = assets.filter(a => a.type === 'crypto');
  const forex = assets.filter(a => a.type === 'forex');
  const commodities = assets.filter(a => a.type === 'commodity');

  const sectorData = [
    { name: 'Technology', value: 38.4 },
    { name: 'Financials', value: 13.2 },
    { name: 'Healthcare', value: 12.8 },
    { name: 'Consumer Disc.', value: 10.5 },
    { name: 'Industrials', value: 8.9 },
    { name: 'Energy', value: 4.6 },
    { name: 'Materials', value: 3.4 },
    { name: 'Other', value: 8.2 },
  ];

  // Macro data
  const macroData = [
    { name: 'Fed Rate', value: '5.25–5.50%', change: 'On hold', color: 'text-nexus-accent' },
    { name: 'CPI (YoY)', value: '3.2%', change: '↓ Cooling', color: 'text-nexus-up' },
    { name: 'GDP Growth', value: '+2.8%', change: '↑ Strong', color: 'text-nexus-up' },
    { name: 'Unemployment', value: '3.9%', change: '→ Stable', color: 'text-nexus-text' },
    { name: 'DXY (Dollar)', value: '104.2', change: '↑ +0.3%', color: 'text-nexus-up' },
    { name: '10Y Treasury', value: '4.28%', change: '↓ -2bp', color: 'text-nexus-up' },
  ];

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Live status bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-nexus-text-dim">
          {error ? (
            <><WifiOff className="w-3.5 h-3.5 text-nexus-down" /> <span className="text-nexus-down">{error}</span></>
          ) : (
            <><Wifi className="w-3.5 h-3.5 text-nexus-up" /> <span className="text-nexus-up">Live market data</span></>
          )}
          {lastUpdated && <span>· Updated {lastUpdated.toLocaleTimeString('en-US', { hour12: false })}</span>}
        </div>
        <button onClick={refresh} className="flex items-center gap-1.5 text-xs text-nexus-text-muted hover:text-nexus-text transition-colors">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* Indices Banner */}
      <div className="grid grid-cols-4 gap-4">
        {liveIndices.map((idx, i) => (
          <motion.div key={idx.symbol} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
            className="nexus-card px-5 py-4 hover:border-nexus-border-light transition-all">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-nexus-text-dim uppercase tracking-wide font-medium">{idx.name}</span>
              <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${idx.changePct >= 0 ? 'nexus-badge-up' : 'nexus-badge-down'}`}>
                {idx.changePct >= 0 ? '▲' : '▼'} {Math.abs(idx.changePct).toFixed(2)}%
              </span>
            </div>
            <p className="text-xl font-bold font-mono text-nexus-text">{idx.value.toLocaleString()}</p>
            <p className={`text-xs mt-1 ${idx.change >= 0 ? 'text-nexus-up' : 'text-nexus-down'}`}>
              {idx.change >= 0 ? '+' : ''}{idx.change.toFixed(2)} today
            </p>
          </motion.div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-nexus-border">
        {TABS.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={cn('flex items-center gap-2 px-5 pb-3 text-sm font-medium transition-all border-b-2',
              activeTab === tab.key ? 'text-nexus-primary border-nexus-primary' : 'text-nexus-text-muted border-transparent hover:text-nexus-text'
            )}>
            <tab.icon className="w-4 h-4" />{tab.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <motion.div key="overview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
            {/* Macro indicators */}
            <div className="nexus-card p-5">
              <h3 className="text-sm font-bold text-nexus-text mb-4">Macro Economic Indicators</h3>
              <div className="grid grid-cols-6 gap-4">
                {macroData.map(m => (
                  <div key={m.name} className="bg-nexus-bg rounded-xl p-3 border border-nexus-border">
                    <p className="text-[10px] text-nexus-text-dim uppercase tracking-wide mb-1">{m.name}</p>
                    <p className="text-sm font-bold font-mono text-nexus-text">{m.value}</p>
                    <p className={`text-xs mt-0.5 ${m.color}`}>{m.change}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6">
              {/* Heatmap */}
              <div className="col-span-2 nexus-card p-5">
                <h3 className="text-sm font-bold text-nexus-text mb-4">S&P 500 Heatmap</h3>
                <HeatmapChart data={stocks.map(a => ({ symbol: a.symbol, name: a.name, changePct: a.changePct, weight: a.marketCap }))} />
              </div>
              {/* Sector breakdown */}
              <div className="nexus-card p-5">
                <h3 className="text-sm font-bold text-nexus-text mb-4">Sector Allocation (S&P 500)</h3>
                <AllocationChart data={sectorData.map(s => ({ name: s.name, value: s.value }))} height={220} innerRadius={55} />
              </div>
            </div>

            {/* Top movers */}
            <div className="grid grid-cols-3 gap-6">
              {[
                { title: 'Top Gainers', assets: overview.topGainers, type: 'up' },
                { title: 'Top Losers', assets: overview.topLosers, type: 'down' },
                { title: 'Most Active', assets: overview.mostActive, type: 'neutral' },
              ].map(section => (
                <div key={section.title} className="nexus-card p-5">
                  <h3 className="text-sm font-bold text-nexus-text mb-4">{section.title}</h3>
                  <div className="space-y-3">
                    {section.assets.map(a => (
                      <div key={a.symbol} className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center text-[10px] font-bold', {
                            'bg-nexus-up/15 text-nexus-up': section.type === 'up',
                            'bg-nexus-down/15 text-nexus-down': section.type === 'down',
                            'bg-nexus-primary/15 text-nexus-primary': section.type === 'neutral',
                          })}>{a.symbol.slice(0, 2)}</div>
                          <div>
                            <p className="text-sm font-bold text-nexus-text">{a.symbol}</p>
                            <p className="text-[11px] text-nexus-text-dim">{a.sector || a.type}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-mono text-nexus-text">{formatCurrency(a.price)}</p>
                          <span className={a.changePct >= 0 ? 'nexus-badge-up' : 'nexus-badge-down'}>{formatPercent(a.changePct)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {activeTab === 'stocks' && (
          <motion.div key="stocks" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-5">
            <div className="nexus-card p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-nexus-text">US Equities ({stocks.length} assets)</h3>
                <div className="flex gap-2 text-xs">
                  <span className="nexus-badge-up">{stocks.filter(s => s.changePct > 0).length} up</span>
                  <span className="nexus-badge-down">{stocks.filter(s => s.changePct < 0).length} down</span>
                </div>
              </div>
              <AssetTable assets={stocks} />
            </div>
            <div className="nexus-card p-5">
              <h3 className="text-sm font-bold text-nexus-text mb-4">Performance by Stock</h3>
              <BarChartComponent data={stocks.map(s => ({ name: s.symbol, value: s.changePct }))} height={200} />
            </div>
          </motion.div>
        )}

        {activeTab === 'crypto' && (
          <motion.div key="crypto" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-5">
            <div className="nexus-card p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-nexus-text">Cryptocurrency Markets</h3>
                <div className="text-xs text-nexus-text-dim flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-nexus-up" /> 24/7 trading
                </div>
              </div>
              <AssetTable assets={crypto} />
            </div>
            <div className="grid grid-cols-2 gap-5">
              <div className="nexus-card p-5">
                <h3 className="text-sm font-bold text-nexus-text mb-4">Crypto Market Cap Distribution</h3>
                <AllocationChart data={crypto.filter(c => c.marketCap > 0).map(c => ({ name: c.symbol.replace('-USD',''), value: c.marketCap }))} height={200} innerRadius={55} />
              </div>
              <div className="nexus-card p-5">
                <h3 className="text-sm font-bold text-nexus-text mb-4">24h Performance</h3>
                <BarChartComponent data={crypto.map(c => ({ name: c.symbol.replace('-USD',''), value: c.changePct }))} height={200} />
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'forex' && (
          <motion.div key="forex" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-5">
            <div className="nexus-card p-5">
              <h3 className="text-sm font-bold text-nexus-text mb-4">Foreign Exchange</h3>
              <AssetTable assets={forex} />
            </div>
            <div className="nexus-card p-5">
              <h3 className="text-sm font-bold text-nexus-text mb-4">Currency Strength Index (mock)</h3>
              <div className="grid grid-cols-4 gap-4">
                {['USD','EUR','GBP','JPY','CAD','AUD','CHF','CNY'].map((c, i) => {
                  const strength = 30 + Math.random() * 70;
                  return (
                    <div key={c} className="bg-nexus-bg border border-nexus-border rounded-xl p-3">
                      <div className="flex justify-between text-xs mb-2">
                        <span className="font-bold text-nexus-text">{c}</span>
                        <span className={strength > 50 ? 'text-nexus-up' : 'text-nexus-down'}>{strength.toFixed(1)}</span>
                      </div>
                      <div className="h-2 bg-nexus-border rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${strength > 50 ? 'bg-nexus-up' : 'bg-nexus-down'}`} style={{ width: `${strength}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'commodities' && (
          <motion.div key="commodities" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-5">
            <div className="nexus-card p-5">
              <h3 className="text-sm font-bold text-nexus-text mb-4">Commodities Markets</h3>
              <AssetTable assets={commodities} />
            </div>
            <div className="grid grid-cols-2 gap-5">
              <div className="nexus-card p-5">
                <h3 className="text-sm font-bold text-nexus-text mb-4">Energy vs Metals Performance</h3>
                <BarChartComponent
                  data={[
                    { name: 'Gold', value: 0.52 },
                    { name: 'Silver', value: 1.43 },
                    { name: 'Crude Oil', value: -1.02 },
                    { name: 'Natural Gas', value: 2.15 },
                    { name: 'Copper', value: -0.65 },
                    { name: 'Platinum', value: 0.87 },
                  ]}
                  height={180}
                />
              </div>
              <div className="nexus-card p-5">
                <h3 className="text-sm font-bold text-nexus-text mb-4">Commodity Metrics</h3>
                <div className="space-y-3">
                  {[
                    { name: 'Gold/Silver Ratio', value: '79.8', note: 'Historical avg: 65' },
                    { name: 'Oil/Gold Ratio', value: '0.035', note: 'Barrels per oz' },
                    { name: 'Copper Contango', value: '+1.2%', note: '3-month futures' },
                    { name: 'GSCI Index', value: '576.4', note: '+0.8% YTD' },
                  ].map(m => (
                    <div key={m.name} className="flex items-center justify-between py-2 border-b border-nexus-border/50">
                      <div>
                        <p className="text-sm text-nexus-text">{m.name}</p>
                        <p className="text-xs text-nexus-text-dim">{m.note}</p>
                      </div>
                      <p className="text-sm font-bold font-mono text-nexus-primary">{m.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

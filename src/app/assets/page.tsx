'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Star, StarOff, TrendingUp, TrendingDown,
  BarChart3, Plus,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { MARKET_ASSETS } from '@/lib/mock-data';
import { Asset, Candle } from '@/types';
import { useMarketAssets, useCandles } from '@/lib/use-market-data';
import { RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { formatCurrency, formatPercent, formatVolume, getPnlColor, cn } from '@/lib/utils';
import { useAppStore } from '@/lib/store';
import HeatmapChart from '@/components/charts/HeatmapChart';
import BarChartComponent from '@/components/charts/BarChart';
import AllocationChart from '@/components/charts/AllocationChart';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from 'recharts';

const CandlestickChart = dynamic(() => import('@/components/charts/CandlestickChart'), { ssr: false });

const ASSET_TYPES = ['All', 'Stocks', 'Crypto', 'Forex', 'Commodities'];

function TechnicalIndicators({ symbol, price }: { symbol: string; price: number }) {
  const rsi = 45 + Math.random() * 30;
  const macd = (Math.random() - 0.5) * 4;
  const signal = macd + (Math.random() - 0.5) * 1;
  const hist = macd - signal;
  const sma20 = price * (0.97 + Math.random() * 0.06);
  const sma50 = price * (0.92 + Math.random() * 0.1);
  const sma200 = price * (0.85 + Math.random() * 0.1);
  const upper = price * 1.08;
  const lower = price * 0.92;

  const getRSIColor = (r: number) => r > 70 ? 'text-nexus-down' : r < 30 ? 'text-nexus-up' : 'text-nexus-text';
  const getRSILabel = (r: number) => r > 70 ? 'Overbought' : r < 30 ? 'Oversold' : 'Neutral';

  return (
    <div className="space-y-4">
      {/* RSI */}
      <div>
        <div className="flex justify-between text-xs mb-2">
          <span className="text-nexus-text-muted font-medium">RSI (14)</span>
          <div className="flex items-center gap-2">
            <span className={`font-bold ${getRSIColor(rsi)}`}>{rsi.toFixed(1)}</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded ${
              rsi > 70 ? 'bg-nexus-down/20 text-nexus-down' :
              rsi < 30 ? 'bg-nexus-up/20 text-nexus-up' :
              'bg-nexus-border text-nexus-text-dim'
            }`}>{getRSILabel(rsi)}</span>
          </div>
        </div>
        <div className="h-2 bg-nexus-border rounded-full overflow-hidden relative">
          <div className="absolute left-[30%] right-[30%] h-full bg-nexus-up/10 border-x border-nexus-up/30" />
          <div className="h-full bg-nexus-primary/60 rounded-full" style={{ width: `${rsi}%` }} />
        </div>
        <div className="flex justify-between text-[10px] text-nexus-text-dim mt-1">
          <span>0 (Oversold)</span>
          <span>30</span>
          <span>70</span>
          <span>100 (Overbought)</span>
        </div>
      </div>

      {/* MACD */}
      <div>
        <p className="text-xs text-nexus-text-muted font-medium mb-2">MACD (12, 26, 9)</p>
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'MACD', value: macd, showSign: true },
            { label: 'Signal', value: signal, showSign: true },
            { label: 'Histogram', value: hist, showSign: true },
          ].map(item => (
            <div key={item.label} className="bg-nexus-bg rounded-lg p-2 text-center">
              <p className="text-[10px] text-nexus-text-dim mb-1">{item.label}</p>
              <p className={`text-xs font-bold ${item.value >= 0 ? 'text-nexus-up' : 'text-nexus-down'}`}>
                {item.value >= 0 ? '+' : ''}{item.value.toFixed(3)}
              </p>
            </div>
          ))}
        </div>
        <p className="text-xs mt-2 text-nexus-text-dim">
          Signal: <span className={`font-bold ${macd > signal ? 'text-nexus-up' : 'text-nexus-down'}`}>
            {macd > signal ? 'Bullish Crossover' : 'Bearish Crossover'}
          </span>
        </p>
      </div>

      {/* Moving Averages */}
      <div>
        <p className="text-xs text-nexus-text-muted font-medium mb-2">Moving Averages</p>
        <div className="space-y-1.5">
          {[
            { label: 'SMA 20', value: sma20 },
            { label: 'SMA 50', value: sma50 },
            { label: 'SMA 200', value: sma200 },
          ].map(ma => (
            <div key={ma.label} className="flex items-center justify-between text-xs">
              <span className="text-nexus-text-dim">{ma.label}</span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-nexus-text">{formatCurrency(ma.value)}</span>
                <span className={price > ma.value ? 'text-nexus-up text-[10px]' : 'text-nexus-down text-[10px]'}>
                  {price > ma.value ? '▲ Above' : '▼ Below'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bollinger Bands */}
      <div>
        <p className="text-xs text-nexus-text-muted font-medium mb-2">Bollinger Bands (20, 2)</p>
        <div className="relative h-6 bg-nexus-border rounded-full overflow-hidden">
          <div
            className="absolute h-full bg-nexus-primary/20 border-x border-nexus-primary/30"
            style={{ left: '10%', width: '80%' }}
          />
          <div
            className="absolute w-1.5 h-full bg-nexus-primary rounded-full"
            style={{ left: `${((price - lower) / (upper - lower)) * 100}%`, transform: 'translateX(-50%)' }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-nexus-text-dim mt-1">
          <span>Lower: {formatCurrency(lower)}</span>
          <span>Upper: {formatCurrency(upper)}</span>
        </div>
      </div>

      {/* Summary */}
      <div className="bg-nexus-bg rounded-xl p-3 border border-nexus-border">
        <p className="text-xs text-nexus-text-muted font-medium mb-2">Technical Rating</p>
        {[
          { label: 'Short Term', rating: rsi > 50 ? 'Bullish' : 'Bearish', score: rsi > 50 ? rsi - 50 : 50 - rsi },
          { label: 'Medium Term', rating: price > sma50 ? 'Bullish' : 'Bearish', score: 65 },
          { label: 'Long Term', rating: price > sma200 ? 'Bullish' : 'Bearish', score: 70 },
        ].map(r => (
          <div key={r.label} className="flex items-center justify-between text-xs mb-1">
            <span className="text-nexus-text-dim">{r.label}</span>
            <span className={r.rating === 'Bullish' ? 'text-nexus-up font-bold' : 'text-nexus-down font-bold'}>
              {r.rating}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AssetsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const [selectedAsset, setSelectedAsset] = useState<Asset>(MARKET_ASSETS[0]);
  const [activeTab, setActiveTab] = useState<'chart' | 'technicals' | 'overview'>('chart');
  const { watchlist, addToWatchlist, removeFromWatchlist } = useAppStore();

  // Live market data
  const { assets, loading: assetsLoading, error: assetsError, lastUpdated, refresh } = useMarketAssets();
  const { candles, loading: candlesLoading, error: candlesError } = useCandles(selectedAsset.symbol);

  // Keep selectedAsset in sync with live prices
  useEffect(() => {
    const live = assets.find(a => a.symbol === selectedAsset.symbol);
    if (live) setSelectedAsset(live);
  }, [assets, selectedAsset.symbol]);

  const filteredAssets = useMemo(() => {
    return assets.filter(a => {
      const matchesType = selectedType === 'All' ||
        (selectedType === 'Stocks' && a.type === 'stock') ||
        (selectedType === 'Crypto' && a.type === 'crypto') ||
        (selectedType === 'Forex' && a.type === 'forex') ||
        (selectedType === 'Commodities' && a.type === 'commodity');
      const matchesSearch = !searchQuery ||
        a.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesType && matchesSearch;
    });
  }, [selectedType, searchQuery]);

  const isWatchlisted = watchlist.includes(selectedAsset.symbol);

  const priceData = candles.slice(-30).map(c => ({
    date: new Date(c.ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    price: c.close,
    volume: c.volume,
  }));

  return (
    <div className="flex h-full overflow-hidden">
      {/* Asset List Panel */}
      <div className="w-72 flex-shrink-0 border-r border-nexus-border flex flex-col bg-nexus-surface">
        <div className="p-4 border-b border-nexus-border">
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-nexus-text-dim" />
            <input
              type="text"
              placeholder="Search assets..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-8 pr-3 text-sm bg-nexus-card border border-nexus-border rounded-xl text-nexus-text placeholder:text-nexus-text-dim focus:outline-none focus:border-nexus-primary/50"
            />
          </div>
          <div className="flex gap-1 flex-wrap">
            {ASSET_TYPES.map(type => (
              <button
                key={type}
                onClick={() => setSelectedType(type)}
                className={cn(
                  'text-xs px-2.5 py-1 rounded-lg transition-all',
                  selectedType === type
                    ? 'bg-nexus-primary/20 text-nexus-primary border border-nexus-primary/30'
                    : 'text-nexus-text-dim hover:text-nexus-text bg-nexus-card border border-nexus-border'
                )}
              >
                {type}
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {filteredAssets.map((asset) => {
            const isSelected = selectedAsset.symbol === asset.symbol;
            return (
              <motion.div
                key={asset.symbol}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedAsset(asset)}
                className={cn(
                  'px-4 py-3 cursor-pointer border-b border-nexus-border/50 transition-all',
                  isSelected ? 'bg-nexus-primary/10 border-l-2 border-l-nexus-primary' : 'hover:bg-nexus-border/30'
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className={cn(
                      'w-8 h-8 rounded-xl flex items-center justify-center text-[10px] font-bold',
                      asset.type === 'crypto' ? 'bg-nexus-secondary/20 text-nexus-secondary' :
                      asset.type === 'forex' ? 'bg-nexus-accent/20 text-nexus-accent' :
                      asset.type === 'commodity' ? 'bg-orange-500/20 text-orange-400' :
                      'bg-nexus-primary/20 text-nexus-primary'
                    )}>
                      {asset.symbol.slice(0, 2)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-nexus-text">{asset.symbol.split('/')[0].split('-')[0]}</p>
                      <p className="text-[11px] text-nexus-text-dim truncate max-w-[100px]">{asset.name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold font-mono text-nexus-text">
                      {formatCurrency(asset.price)}
                    </p>
                    <span className={cn('text-[11px] font-medium', asset.changePct >= 0 ? 'text-nexus-up' : 'text-nexus-down')}>
                      {formatPercent(asset.changePct)}
                    </span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Main Detail Panel */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Asset Header */}
        <div className="flex-shrink-0 p-5 border-b border-nexus-border bg-nexus-surface">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className={cn(
                'w-12 h-12 rounded-2xl flex items-center justify-center text-sm font-bold',
                selectedAsset.type === 'crypto' ? 'bg-nexus-secondary/20 text-nexus-secondary border border-nexus-secondary/30' :
                selectedAsset.type === 'forex' ? 'bg-nexus-accent/20 text-nexus-accent border border-nexus-accent/30' :
                'bg-nexus-primary/20 text-nexus-primary border border-nexus-primary/30'
              )}>
                {selectedAsset.symbol.slice(0, 2)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold text-nexus-text">{selectedAsset.name}</h2>
                  <span className="text-xs bg-nexus-border text-nexus-text-dim px-2 py-0.5 rounded-lg capitalize">
                    {selectedAsset.type}
                  </span>
                  {assetsError ? (
                    <span className="flex items-center gap-1 text-[10px] text-nexus-down"><WifiOff className="w-3 h-3" />Offline</span>
                  ) : (
                    <span className="flex items-center gap-1 text-[10px] text-nexus-up"><Wifi className="w-3 h-3" />Live</span>
                  )}
                </div>
                <p className="text-xs text-nexus-text-dim mt-0.5">
                  {selectedAsset.symbol}
                  {lastUpdated && (
                    <span className="ml-2 text-nexus-text-dim">
                      · Updated {lastUpdated.toLocaleTimeString('en-US', { hour12: false })}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <p className="text-3xl font-bold font-mono text-nexus-text">{formatCurrency(selectedAsset.price)}</p>
                <div className="flex items-center gap-2 mt-1 justify-end">
                  {selectedAsset.changePct >= 0
                    ? <TrendingUp className="w-4 h-4 text-nexus-up" />
                    : <TrendingDown className="w-4 h-4 text-nexus-down" />
                  }
                  <span className={selectedAsset.changePct >= 0 ? 'text-nexus-up font-bold' : 'text-nexus-down font-bold'}>
                    {formatPercent(selectedAsset.changePct)} ({formatCurrency(selectedAsset.change)})
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => isWatchlisted ? removeFromWatchlist(selectedAsset.symbol) : addToWatchlist(selectedAsset.symbol)}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-all',
                    isWatchlisted
                      ? 'bg-nexus-accent/10 text-nexus-accent border-nexus-accent/30'
                      : 'bg-nexus-card text-nexus-text-muted border-nexus-border hover:border-nexus-border-light'
                  )}
                >
                  {isWatchlisted ? <Star className="w-3.5 h-3.5 fill-current" /> : <Star className="w-3.5 h-3.5" />}
                  {isWatchlisted ? 'Watching' : 'Watch'}
                </button>
                <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-nexus-primary/20 text-nexus-primary border border-nexus-primary/30 hover:bg-nexus-primary/30 transition-all">
                  <Plus className="w-3.5 h-3.5" /> Add to Portfolio
                </button>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-6 gap-4 mt-4">
            {[
              { label: 'Open', value: formatCurrency(selectedAsset.price * 0.995) },
              { label: 'High (24h)', value: formatCurrency(selectedAsset.price * 1.025) },
              { label: 'Low (24h)', value: formatCurrency(selectedAsset.price * 0.975) },
              { label: 'Volume (24h)', value: formatVolume(selectedAsset.volume) },
              { label: 'Mkt Cap', value: selectedAsset.marketCap > 0 ? formatVolume(selectedAsset.marketCap) : 'N/A' },
              { label: '52W High', value: formatCurrency(selectedAsset.price * 1.35) },
            ].map(stat => (
              <div key={stat.label} className="bg-nexus-card rounded-xl px-3 py-2 border border-nexus-border">
                <p className="text-[10px] text-nexus-text-dim uppercase tracking-wide">{stat.label}</p>
                <p className="text-sm font-bold font-mono text-nexus-text mt-0.5">{stat.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex-shrink-0 flex gap-1 px-5 pt-4 border-b border-nexus-border bg-nexus-surface">
          {(['chart', 'technicals', 'overview'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                'px-4 pb-3 text-sm font-medium capitalize border-b-2 transition-all',
                activeTab === tab
                  ? 'text-nexus-primary border-nexus-primary'
                  : 'text-nexus-text-muted border-transparent hover:text-nexus-text'
              )}
            >
              {tab === 'technicals' ? 'Technical Analysis' : tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-5">
          <AnimatePresence mode="wait">
            {activeTab === 'chart' && (
              <motion.div
                key="chart"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-5"
              >
                <div className="nexus-card p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-nexus-text">Price Chart - {selectedAsset.symbol}</h3>
                    <div className="flex items-center gap-2">
                      {candlesError && <span className="text-[10px] text-nexus-text-dim italic">{candlesError}</span>}
                      <span className="text-xs text-nexus-text-dim">
                        {candlesLoading ? 'Loading...' : `${candles.length} days • OHLCV Candlestick`}
                      </span>
                    </div>
                  </div>
                  {candlesLoading ? (
                    <div className="flex items-center justify-center h-96 text-nexus-text-dim text-sm">
                      <RefreshCw className="w-5 h-5 animate-spin mr-2" /> Loading chart data...
                    </div>
                  ) : candles.length > 0 ? (
                    <CandlestickChart candles={candles} symbol={selectedAsset.symbol} height={380} />
                  ) : null}
                </div>

                {/* Volume & Price comparison */}
                <div className="grid grid-cols-2 gap-5">
                  <div className="nexus-card p-4">
                    <h3 className="text-sm font-bold text-nexus-text mb-3">30-Day Price Trend</h3>
                    <ResponsiveContainer width="100%" height={160}>
                      <LineChart data={priceData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" strokeOpacity={0.5} />
                        <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false} interval={4} />
                        <YAxis tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={v => formatCurrency(v)} width={70} />
                        <Tooltip
                          contentStyle={{ background: '#111827', border: '1px solid #1e2d45', borderRadius: '12px', color: '#e2e8f0', fontSize: 12 }}
                          formatter={(v: any) => [formatCurrency(v), 'Price']}
                        />
                        <Line type="monotone" dataKey="price" stroke="#00d4ff" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="nexus-card p-4">
                    <h3 className="text-sm font-bold text-nexus-text mb-3">Volume Analysis</h3>
                    <BarChartComponent
                      data={priceData.map(d => ({ name: d.date, value: d.volume }))}
                      height={160}
                      colorByValue={false}
                      formatValue={v => formatVolume(v)}
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'technicals' && (
              <motion.div
                key="technicals"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="grid grid-cols-2 gap-5"
              >
                <div className="nexus-card p-5">
                  <h3 className="text-sm font-bold text-nexus-text mb-4">Technical Indicators</h3>
                  <TechnicalIndicators symbol={selectedAsset.symbol} price={selectedAsset.price} />
                </div>
                <div className="nexus-card p-5">
                  <h3 className="text-sm font-bold text-nexus-text mb-4">Price vs Moving Averages</h3>
                  {candles.length > 0 && (
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={candles.slice(-60).map((c, i) => ({
                        date: new Date(c.ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                        price: c.close,
                        sma20: candles.slice(Math.max(0, i - 20), i + 1).reduce((s, x) => s + x.close, 0) / Math.min(20, i + 1),
                        sma50: candles.slice(Math.max(0, i - 50), i + 1).reduce((s, x) => s + x.close, 0) / Math.min(50, i + 1),
                      }))}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" strokeOpacity={0.5} />
                        <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false} interval={9} />
                        <YAxis tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={v => `$${v.toFixed(0)}`} width={50} />
                        <Tooltip contentStyle={{ background: '#111827', border: '1px solid #1e2d45', borderRadius: '12px', fontSize: 12 }} />
                        <Line type="monotone" dataKey="price" stroke="#00d4ff" strokeWidth={2} dot={false} name="Price" />
                        <Line type="monotone" dataKey="sma20" stroke="#00ff88" strokeWidth={1.5} dot={false} strokeDasharray="4 2" name="SMA 20" />
                        <Line type="monotone" dataKey="sma50" stroke="#f59e0b" strokeWidth={1.5} dot={false} strokeDasharray="4 2" name="SMA 50" />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </motion.div>
            )}

            {activeTab === 'overview' && (
              <motion.div
                key="overview"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-5"
              >
                {/* Sector Heatmap */}
                <div className="nexus-card p-5">
                  <h3 className="text-sm font-bold text-nexus-text mb-4">Sector Heatmap</h3>
                  <HeatmapChart
                    data={assets.filter(a => a.type === 'stock').map(a => ({
                      symbol: a.symbol, name: a.name, changePct: a.changePct,
                    }))}
                  />
                </div>

                {/* Comparison Table */}
                <div className="nexus-card p-5">
                  <h3 className="text-sm font-bold text-nexus-text mb-4">All Assets Comparison</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-nexus-border text-xs text-nexus-text-dim">
                          {['Symbol', 'Name', 'Price', 'Change', '% Change', 'Volume', 'Market Cap', 'Type'].map(h => (
                            <th key={h} className="text-left pb-3 pr-4 font-medium uppercase tracking-wide">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredAssets.map((asset, i) => (
                          <motion.tr
                            key={asset.symbol}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: i * 0.03 }}
                            onClick={() => setSelectedAsset(asset)}
                            className="border-b border-nexus-border/50 hover:bg-nexus-border/20 transition-colors cursor-pointer"
                          >
                            <td className="py-3 pr-4">
                              <span className="text-sm font-bold text-nexus-primary">{asset.symbol}</span>
                            </td>
                            <td className="py-3 pr-4 text-sm text-nexus-text truncate max-w-[140px]">{asset.name}</td>
                            <td className="py-3 pr-4 text-sm font-mono font-bold text-nexus-text">{formatCurrency(asset.price)}</td>
                            <td className={`py-3 pr-4 text-sm font-mono ${getPnlColor(asset.change)}`}>
                              {asset.change >= 0 ? '+' : ''}{formatCurrency(asset.change)}
                            </td>
                            <td className="py-3 pr-4">
                              <span className={asset.changePct >= 0 ? 'nexus-badge-up' : 'nexus-badge-down'}>
                                {formatPercent(asset.changePct)}
                              </span>
                            </td>
                            <td className="py-3 pr-4 text-sm text-nexus-text-muted font-mono">{formatVolume(asset.volume)}</td>
                            <td className="py-3 pr-4 text-sm text-nexus-text-muted font-mono">
                              {asset.marketCap > 0 ? formatVolume(asset.marketCap) : 'N/A'}
                            </td>
                            <td className="py-3">
                              <span className="text-xs bg-nexus-border text-nexus-text-dim px-2 py-0.5 rounded-lg capitalize">
                                {asset.type}
                              </span>
                            </td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

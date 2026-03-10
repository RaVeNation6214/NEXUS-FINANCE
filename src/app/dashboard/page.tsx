'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  DollarSign, TrendingUp, TrendingDown, BarChart3, Activity,
  Zap, Globe, ArrowUpRight, ArrowDownRight, RefreshCw, Eye,
} from 'lucide-react';
import StatCard from '@/components/ui/StatCard';
import PortfolioLineChart from '@/components/charts/PortfolioLineChart';
import AllocationChart from '@/components/charts/AllocationChart';
import BarChartComponent from '@/components/charts/BarChart';
import HeatmapChart from '@/components/charts/HeatmapChart';
import {
  getMarketOverview, getMockPortfolio, generateCandles,
  MARKET_ASSETS, SECTORS_DATA, PERFORMANCE_DATA,
} from '@/lib/mock-data';
import { formatCurrency, formatPercent, formatVolume, getPnlColor } from '@/lib/utils';
import { useAppStore } from '@/lib/store';
import { useMarketAssets, usePrices } from '@/lib/use-market-data';
import Link from 'next/link';

export default function DashboardPage() {
  const baseOverview = getMarketOverview();
  const { portfolio } = useAppStore();
  const { assets } = useMarketAssets();
  const livePrices = usePrices();

  // Merge live index prices from SPY, QQQ, DIA, ^VIX
  const INDEX_LIVE_MAP: Record<string, string> = {
    'SPY': 'SPY', 'QQQ': 'QQQ', 'DIA': 'DIA', 'VIX': '^VIX',
  };
  const overview = {
    ...baseOverview,
    indices: baseOverview.indices.map(idx => {
      const p = livePrices[INDEX_LIVE_MAP[idx.symbol] ?? idx.symbol];
      return p ? { ...idx, value: p.price, change: p.change, changePct: p.changePct } : idx;
    }),
    topGainers: [...assets].filter(a => a.type === 'stock').sort((a, b) => b.changePct - a.changePct).slice(0, 5),
    topLosers: [...assets].filter(a => a.type === 'stock').sort((a, b) => a.changePct - b.changePct).slice(0, 5),
  };
  const [portfolioHistory, setPortfolioHistory] = useState<any[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState('1Y');

  useEffect(() => {
    // Generate mock portfolio history
    const candles = generateCandles(portfolio.totalValue, 365, 0.012, 0.001);
    const history = candles.map(c => ({
      date: new Date(c.ts).toISOString().split('T')[0],
      value: c.close,
      benchmark: c.close * (0.85 + Math.random() * 0.05),
    }));
    setPortfolioHistory(history);
  }, []);

  const allocationData = [
    { name: 'Stocks', value: 75_297.90 },
    { name: 'Crypto', value: 36_868.28 },
    { name: 'Commodities', value: 4_769.00 },
    { name: 'Cash', value: 15_240.00 },
  ];

  const periods = ['1D', '1W', '1M', '3M', '6M', '1Y', 'ALL'];

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Indices Row */}
      <div className="grid grid-cols-4 gap-4">
        {overview.indices.map((idx, i) => (
          <motion.div
            key={idx.symbol}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="nexus-card px-5 py-4 hover:border-nexus-border-light transition-all"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-nexus-text-dim uppercase tracking-wide">{idx.name}</span>
              <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${idx.changePct >= 0 ? 'nexus-badge-up' : 'nexus-badge-down'}`}>
                {idx.changePct >= 0 ? '▲' : '▼'} {Math.abs(idx.changePct).toFixed(2)}%
              </span>
            </div>
            <p className="text-xl font-bold text-nexus-text font-mono">
              {idx.value.toLocaleString('en-US', { maximumFractionDigits: 2 })}
            </p>
            <p className={`text-xs mt-1 ${idx.change >= 0 ? 'text-nexus-up' : 'text-nexus-down'}`}>
              {idx.change >= 0 ? '+' : ''}{idx.change.toFixed(2)} today
            </p>
          </motion.div>
        ))}
      </div>

      {/* Portfolio Stats */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard
          title="Total Portfolio Value"
          value={formatCurrency(portfolio.totalValue)}
          change={`+${formatCurrency(portfolio.totalPnl)}`}
          changeType="up"
          icon={DollarSign}
          subtitle="All time P&L"
          delay={0.1}
        />
        <StatCard
          title="Total Return"
          value={formatPercent(portfolio.totalPnlPct)}
          change="+2.4% today"
          changeType="up"
          icon={TrendingUp}
          subtitle="Since inception"
          delay={0.15}
        />
        <StatCard
          title="Cash Balance"
          value={formatCurrency(portfolio.cashBalance)}
          icon={Activity}
          subtitle="Available to invest"
          delay={0.2}
        />
        <StatCard
          title="Positions"
          value={String(portfolio.positions.length)}
          change={`${portfolio.positions.filter(p => p.pnl > 0).length} profitable`}
          changeType="up"
          icon={BarChart3}
          subtitle={`${portfolio.positions.filter(p => p.pnl < 0).length} in loss`}
          delay={0.25}
        />
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-3 gap-6">
        {/* Portfolio Chart */}
        <div className="col-span-2 nexus-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-nexus-text">Portfolio Performance</h2>
              <p className="text-xs text-nexus-text-dim mt-0.5">vs S&P 500 benchmark</p>
            </div>
            <div className="flex items-center gap-1">
              {periods.map(p => (
                <button
                  key={p}
                  onClick={() => setSelectedPeriod(p)}
                  className={`text-xs px-2.5 py-1 rounded-lg transition-all ${
                    selectedPeriod === p
                      ? 'bg-nexus-primary/20 text-nexus-primary border border-nexus-primary/30'
                      : 'text-nexus-text-dim hover:text-nexus-text'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-4 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-0.5 bg-nexus-up rounded" />
              <span className="text-xs text-nexus-text-dim">Portfolio</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-0.5 bg-nexus-secondary rounded" style={{ backgroundImage: 'repeating-linear-gradient(90deg, #7c3aed 0, #7c3aed 4px, transparent 4px, transparent 8px)' }} />
              <span className="text-xs text-nexus-text-dim">S&P 500</span>
            </div>
          </div>
          {portfolioHistory.length > 0 && (
            <PortfolioLineChart data={portfolioHistory} showBenchmark height={240} />
          )}
        </div>

        {/* Allocation */}
        <div className="nexus-card p-5">
          <h2 className="text-base font-bold text-nexus-text mb-4">Asset Allocation</h2>
          <AllocationChart data={allocationData} height={180} innerRadius={50} />
          <div className="mt-4 space-y-2">
            {SECTORS_DATA.slice(0, 4).map((s) => (
              <div key={s.sector} className="flex items-center gap-2">
                <div className="flex-1">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-nexus-text-muted">{s.sector}</span>
                    <span className={s.change >= 0 ? 'text-nexus-up' : 'text-nexus-down'}>
                      {s.change >= 0 ? '+' : ''}{s.change}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-nexus-border rounded-full overflow-hidden">
                    <div
                      className="h-full bg-nexus-primary rounded-full"
                      style={{ width: `${s.allocation}%` }}
                    />
                  </div>
                </div>
                <span className="text-xs font-bold text-nexus-text w-10 text-right">{s.allocation}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Middle Row */}
      <div className="grid grid-cols-3 gap-6">
        {/* Monthly Performance */}
        <div className="nexus-card p-5">
          <h2 className="text-base font-bold text-nexus-text mb-1">Monthly Returns</h2>
          <p className="text-xs text-nexus-text-dim mb-4">Portfolio vs Benchmark</p>
          <BarChartComponent data={PERFORMANCE_DATA.map(d => ({ name: d.month, value: d.portfolio }))} height={160} />
        </div>

        {/* Market Heatmap */}
        <div className="col-span-2 nexus-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-nexus-text">Market Heatmap</h2>
              <p className="text-xs text-nexus-text-dim">Top stocks by market cap</p>
            </div>
            <div className="flex items-center gap-2 text-xs text-nexus-text-dim">
              <Activity className="w-3.5 h-3.5 text-nexus-up" />
              <span>Live</span>
            </div>
          </div>
          <HeatmapChart
            data={assets.filter(a => a.type === 'stock').map(a => ({
              symbol: a.symbol,
              name: a.name,
              changePct: a.changePct,
              weight: a.marketCap,
            }))}
          />
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-3 gap-6">
        {/* Top Movers */}
        <div className="nexus-card p-5">
          <h2 className="text-base font-bold text-nexus-text mb-4">Top Gainers</h2>
          <div className="space-y-3">
            {overview.topGainers.map((asset) => (
              <div key={asset.symbol} className="flex items-center justify-between hover:bg-nexus-border/30 rounded-lg p-2 -mx-2 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-nexus-up/10 border border-nexus-up/20 flex items-center justify-center">
                    <span className="text-[10px] font-bold text-nexus-up">{asset.symbol.slice(0, 2)}</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-nexus-text">{asset.symbol}</p>
                    <p className="text-xs text-nexus-text-dim">{asset.sector}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-nexus-text">{formatCurrency(asset.price)}</p>
                  <span className="nexus-badge-up">{formatPercent(asset.changePct)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Losers */}
        <div className="nexus-card p-5">
          <h2 className="text-base font-bold text-nexus-text mb-4">Top Losers</h2>
          <div className="space-y-3">
            {overview.topLosers.map((asset) => (
              <div key={asset.symbol} className="flex items-center justify-between hover:bg-nexus-border/30 rounded-lg p-2 -mx-2 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-nexus-down/10 border border-nexus-down/20 flex items-center justify-center">
                    <span className="text-[10px] font-bold text-nexus-down">{asset.symbol.slice(0, 2)}</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-nexus-text">{asset.symbol}</p>
                    <p className="text-xs text-nexus-text-dim">{asset.sector}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-nexus-text">{formatCurrency(asset.price)}</p>
                  <span className="nexus-badge-down">{formatPercent(asset.changePct)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Market Sentiment */}
        <div className="nexus-card p-5">
          <h2 className="text-base font-bold text-nexus-text mb-4">Market Sentiment</h2>
          <div className="flex flex-col items-center">
            {/* Gauge */}
            <div className="relative w-40 h-20 mb-4">
              <svg viewBox="0 0 160 80" className="w-full h-full">
                <defs>
                  <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#ff3366" />
                    <stop offset="50%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#00ff88" />
                  </linearGradient>
                </defs>
                <path d="M 20 75 A 60 60 0 0 1 140 75" fill="none" stroke="#1e2d45" strokeWidth="12" strokeLinecap="round" />
                <path
                  d="M 20 75 A 60 60 0 0 1 140 75"
                  fill="none"
                  stroke="url(#gaugeGrad)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={`${(overview.sentiment / 100) * 188} 188`}
                />
                {/* Needle */}
                <line
                  x1="80" y1="75"
                  x2={80 + 50 * Math.cos(Math.PI - (overview.sentiment / 100) * Math.PI)}
                  y2={75 - 50 * Math.sin((overview.sentiment / 100) * Math.PI)}
                  stroke="#00d4ff"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle cx="80" cy="75" r="4" fill="#00d4ff" />
              </svg>
            </div>
            <div className="text-3xl font-bold gradient-text mb-1">{overview.sentiment}</div>
            <div className="text-sm font-medium text-nexus-up mb-4">
              {overview.sentiment >= 70 ? 'Greed' : overview.sentiment >= 40 ? 'Neutral' : 'Fear'}
            </div>
            <div className="w-full space-y-2">
              {[
                { label: 'Fear & Greed', value: overview.sentiment },
                { label: 'Volatility (VIX)', value: 86 },
                { label: 'Safe Haven Demand', value: 34 },
                { label: 'Momentum', value: 72 },
              ].map(item => (
                <div key={item.label} className="flex items-center gap-2">
                  <span className="text-xs text-nexus-text-dim w-36">{item.label}</span>
                  <div className="flex-1 h-1.5 bg-nexus-border rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.value >= 50 ? 'bg-nexus-up' : 'bg-nexus-down'}`}
                      style={{ width: `${item.value}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold text-nexus-text w-6 text-right">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Portfolio Positions Preview */}
      <div className="nexus-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-nexus-text">Portfolio Holdings</h2>
          <Link href="/portfolio" className="text-xs text-nexus-primary hover:text-nexus-primary/80 flex items-center gap-1">
            View All <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-nexus-border">
                {['Asset', 'Quantity', 'Avg Price', 'Current', 'Value', 'P&L', 'P&L %'].map(h => (
                  <th key={h} className="text-left text-xs font-medium text-nexus-text-dim uppercase tracking-wide pb-3 pr-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {portfolio.positions.map((pos, i) => (
                <motion.tr
                  key={pos.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.05 }}
                  className="border-b border-nexus-border/50 hover:bg-nexus-border/20 transition-colors"
                >
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-bold ${
                        pos.type === 'crypto' ? 'bg-nexus-secondary/20 text-nexus-secondary' :
                        pos.type === 'commodity' ? 'bg-nexus-accent/20 text-nexus-accent' :
                        'bg-nexus-primary/20 text-nexus-primary'
                      }`}>
                        {pos.symbol.slice(0, 2)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-nexus-text">{pos.symbol}</p>
                        <p className="text-[11px] text-nexus-text-dim">{pos.type}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-sm font-mono text-nexus-text">{pos.quantity}</td>
                  <td className="py-3 pr-4 text-sm font-mono text-nexus-text-muted">{formatCurrency(pos.avgPrice)}</td>
                  <td className="py-3 pr-4 text-sm font-mono text-nexus-text">{formatCurrency(pos.currentPrice)}</td>
                  <td className="py-3 pr-4 text-sm font-bold text-nexus-text">{formatCurrency(pos.value)}</td>
                  <td className={`py-3 pr-4 text-sm font-mono ${getPnlColor(pos.pnl)}`}>
                    {pos.pnl >= 0 ? '+' : ''}{formatCurrency(pos.pnl)}
                  </td>
                  <td className="py-3">
                    <span className={pos.pnlPct >= 0 ? 'nexus-badge-up' : 'nexus-badge-down'}>
                      {formatPercent(pos.pnlPct)}
                    </span>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

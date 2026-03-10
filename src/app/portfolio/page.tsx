'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Trash2, TrendingUp, TrendingDown, DollarSign,
  BarChart3, PieChart, Activity, ArrowUpRight, AlertCircle,
} from 'lucide-react';
import AllocationChart from '@/components/charts/AllocationChart';
import PortfolioLineChart from '@/components/charts/PortfolioLineChart';
import BarChartComponent from '@/components/charts/BarChart';
import StatCard from '@/components/ui/StatCard';
import { generateCandles, SECTORS_DATA, PERFORMANCE_DATA } from '@/lib/mock-data';
import { formatCurrency, formatPercent, getPnlColor, cn } from '@/lib/utils';
import { useUserData } from '@/lib/user-data-store';
import { PortfolioPosition } from '@/types';
import toast from 'react-hot-toast';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, Tooltip, ScatterChart, Scatter, XAxis, YAxis,
  CartesianGrid, ZAxis,
} from 'recharts';

function AddPositionModal({ onClose, onAdd }: { onClose: () => void; onAdd: (pos: any) => void }) {
  const [form, setForm] = useState({
    symbol: '', name: '', quantity: '', avgPrice: '', type: 'stock' as const,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.symbol || !form.name || !form.quantity || !form.avgPrice) {
      toast.error('Please fill all fields');
      return;
    }
    onAdd({
      symbol: form.symbol.toUpperCase(),
      name: form.name,
      quantity: parseFloat(form.quantity),
      avgPrice: parseFloat(form.avgPrice),
      currentPrice: parseFloat(form.avgPrice) * (1 + (Math.random() - 0.4) * 0.3),
      type: form.type,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="nexus-card p-6 w-96 border border-nexus-border-light"
      >
        <h3 className="text-base font-bold text-nexus-text mb-4">Add Position</h3>
        <form onSubmit={handleSubmit} className="space-y-3">
          {[
            { key: 'symbol', label: 'Symbol', placeholder: 'AAPL' },
            { key: 'name', label: 'Asset Name', placeholder: 'Apple Inc.' },
            { key: 'quantity', label: 'Quantity', placeholder: '100', type: 'number' },
            { key: 'avgPrice', label: 'Avg Buy Price ($)', placeholder: '150.00', type: 'number' },
          ].map(field => (
            <div key={field.key}>
              <label className="text-xs text-nexus-text-muted mb-1 block">{field.label}</label>
              <input
                type={field.type || 'text'}
                placeholder={field.placeholder}
                value={(form as any)[field.key]}
                onChange={e => setForm(prev => ({ ...prev, [field.key]: e.target.value }))}
                className="w-full h-9 px-3 text-sm bg-nexus-bg border border-nexus-border rounded-xl text-nexus-text placeholder:text-nexus-text-dim focus:outline-none focus:border-nexus-primary/50"
              />
            </div>
          ))}
          <div>
            <label className="text-xs text-nexus-text-muted mb-1 block">Asset Type</label>
            <select
              value={form.type}
              onChange={e => setForm(prev => ({ ...prev, type: e.target.value as any }))}
              className="w-full h-9 px-3 text-sm bg-nexus-bg border border-nexus-border rounded-xl text-nexus-text focus:outline-none focus:border-nexus-primary/50"
            >
              <option value="stock">Stock</option>
              <option value="crypto">Crypto</option>
              <option value="forex">Forex</option>
              <option value="commodity">Commodity</option>
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 h-9 rounded-xl bg-nexus-border text-nexus-text-muted text-sm hover:bg-nexus-border-light transition-colors">
              Cancel
            </button>
            <button type="submit" className="flex-1 h-9 rounded-xl bg-nexus-primary/20 text-nexus-primary border border-nexus-primary/30 text-sm hover:bg-nexus-primary/30 transition-colors font-medium">
              Add Position
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

const RISK_METRICS = [
  { metric: 'Sharpe Ratio', value: '1.42', rating: 'Good', color: 'text-nexus-up', desc: 'Risk-adjusted return' },
  { metric: 'Beta', value: '1.18', rating: 'Moderate', color: 'text-nexus-accent', desc: 'Market sensitivity' },
  { metric: 'Alpha', value: '8.4%', rating: 'Excellent', color: 'text-nexus-up', desc: 'Excess return vs benchmark' },
  { metric: 'Max Drawdown', value: '-18.2%', rating: 'Acceptable', color: 'text-nexus-accent', desc: 'Peak-to-trough decline' },
  { metric: 'VaR (95%)', value: '-3.2%', rating: 'Low', color: 'text-nexus-up', desc: 'Daily value at risk' },
  { metric: 'Volatility', value: '18.4%', rating: 'Moderate', color: 'text-nexus-accent', desc: 'Annual std deviation' },
  { metric: 'Sortino Ratio', value: '1.95', rating: 'Good', color: 'text-nexus-up', desc: 'Downside risk-adjusted' },
  { metric: 'Calmar Ratio', value: '0.65', rating: 'Fair', color: 'text-nexus-text-muted', desc: 'Return / max drawdown' },
];

const RADAR_DATA = [
  { subject: 'Returns', value: 82 },
  { subject: 'Volatility', value: 58 },
  { subject: 'Diversification', value: 71 },
  { subject: 'Risk-Adj', value: 75 },
  { subject: 'Liquidity', value: 88 },
  { subject: 'Momentum', value: 63 },
];

export default function PortfolioPage() {
  const { portfolio, removePosition, addPosition } = useUserData();
  const [activeTab, setActiveTab] = useState<'holdings' | 'performance' | 'risk' | 'analytics'>('holdings');
  const [showAddModal, setShowAddModal] = useState(false);
  const [portfolioHistory, setPortfolioHistory] = useState<any[]>([]);
  const [sortBy, setSortBy] = useState<'value' | 'pnl' | 'pnlPct'>('value');

  useEffect(() => {
    const candles = generateCandles(portfolio.totalValue, 365, 0.012, 0.001);
    const history = candles.map(c => ({
      date: new Date(c.ts).toISOString().split('T')[0],
      value: c.close,
      benchmark: c.close * (0.82 + Math.random() * 0.06),
    }));
    setPortfolioHistory(history);
  }, []);

  const sortedPositions = [...portfolio.positions].sort((a, b) => {
    if (sortBy === 'value') return b.value - a.value;
    if (sortBy === 'pnl') return b.pnl - a.pnl;
    return b.pnlPct - a.pnlPct;
  });

  const allocationData = portfolio.positions.map(p => ({
    name: p.symbol,
    value: p.value,
  }));

  const pnlByAsset = sortedPositions.map(p => ({
    name: p.symbol,
    value: parseFloat(p.pnlPct.toFixed(2)),
  }));

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <AnimatePresence>
        {showAddModal && (
          <AddPositionModal
            onClose={() => setShowAddModal(false)}
            onAdd={(pos) => {
              addPosition(pos);
              toast.success(`Added ${pos.symbol} to portfolio`);
            }}
          />
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-nexus-text">{portfolio.name}</h1>
          <p className="text-sm text-nexus-text-dim mt-1">{portfolio.positions.length} positions • Updated just now</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-nexus-primary/20 text-nexus-primary border border-nexus-primary/30 rounded-xl text-sm font-medium hover:bg-nexus-primary/30 transition-all"
        >
          <Plus className="w-4 h-4" /> Add Position
        </button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard
          title="Total Value"
          value={formatCurrency(portfolio.totalValue)}
          change={formatCurrency(portfolio.totalPnl)}
          changeType={portfolio.totalPnl >= 0 ? 'up' : 'down'}
          icon={DollarSign}
          subtitle="Total P&L"
          delay={0}
        />
        <StatCard
          title="Total Return"
          value={formatPercent(portfolio.totalPnlPct)}
          change="+2.4% today"
          changeType="up"
          icon={TrendingUp}
          subtitle="All time"
          delay={0.05}
        />
        <StatCard
          title="Invested Capital"
          value={formatCurrency(portfolio.totalCost)}
          icon={BarChart3}
          subtitle="Cost basis"
          delay={0.1}
        />
        <StatCard
          title="Cash Balance"
          value={formatCurrency(portfolio.cashBalance)}
          icon={Activity}
          subtitle="Buying power"
          delay={0.15}
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-nexus-border">
        {(['holdings', 'performance', 'risk', 'analytics'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              'px-5 pb-3 text-sm font-medium capitalize transition-all border-b-2',
              activeTab === tab
                ? 'text-nexus-primary border-nexus-primary'
                : 'text-nexus-text-muted border-transparent hover:text-nexus-text'
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* Holdings Tab */}
        {activeTab === 'holdings' && (
          <motion.div key="holdings" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">
            <div className="grid grid-cols-3 gap-5">
              {/* Allocation Chart */}
              <div className="nexus-card p-5">
                <h3 className="text-sm font-bold text-nexus-text mb-4">Portfolio Allocation</h3>
                <AllocationChart data={allocationData} height={200} innerRadius={55} />
              </div>

              {/* P&L by Asset */}
              <div className="nexus-card p-5">
                <h3 className="text-sm font-bold text-nexus-text mb-4">Return by Position</h3>
                <BarChartComponent data={pnlByAsset} height={200} />
              </div>

              {/* Sector Breakdown */}
              <div className="nexus-card p-5">
                <h3 className="text-sm font-bold text-nexus-text mb-4">Sector Breakdown</h3>
                <AllocationChart data={SECTORS_DATA.map(s => ({ name: s.sector, value: s.value }))} height={200} innerRadius={55} />
              </div>
            </div>

            {/* Holdings Table */}
            <div className="nexus-card p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-nexus-text">Positions</h3>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-nexus-text-dim">Sort by:</span>
                  {(['value', 'pnl', 'pnlPct'] as const).map(s => (
                    <button
                      key={s}
                      onClick={() => setSortBy(s)}
                      className={cn(
                        'text-xs px-2.5 py-1 rounded-lg transition-all',
                        sortBy === s
                          ? 'bg-nexus-primary/20 text-nexus-primary border border-nexus-primary/30'
                          : 'text-nexus-text-dim hover:text-nexus-text bg-nexus-card border border-nexus-border'
                      )}
                    >
                      {s === 'pnlPct' ? 'Return %' : s === 'pnl' ? 'P&L $' : 'Value'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-nexus-border text-xs text-nexus-text-dim uppercase tracking-wide">
                      {['Asset', 'Qty', 'Avg Cost', 'Current Price', 'Market Value', 'Cost Basis', 'P&L', 'Return', 'Weight', ''].map(h => (
                        <th key={h} className="text-left pb-3 pr-4 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sortedPositions.map((pos, i) => {
                      const weight = (pos.value / portfolio.totalValue) * 100;
                      return (
                        <motion.tr
                          key={pos.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.04 }}
                          className="border-b border-nexus-border/50 hover:bg-nexus-border/20 transition-colors group"
                        >
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-2.5">
                              <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center text-[10px] font-bold', {
                                'bg-nexus-secondary/20 text-nexus-secondary': pos.type === 'crypto',
                                'bg-nexus-accent/20 text-nexus-accent': pos.type === 'commodity',
                                'bg-nexus-primary/20 text-nexus-primary': pos.type === 'stock',
                              })}>
                                {pos.symbol.slice(0, 2)}
                              </div>
                              <div>
                                <p className="text-sm font-bold text-nexus-text">{pos.symbol}</p>
                                <p className="text-[11px] text-nexus-text-dim">{pos.name}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-sm font-mono text-nexus-text">{pos.quantity}</td>
                          <td className="py-3 pr-4 text-sm font-mono text-nexus-text-muted">{formatCurrency(pos.avgPrice)}</td>
                          <td className="py-3 pr-4 text-sm font-mono text-nexus-text">{formatCurrency(pos.currentPrice)}</td>
                          <td className="py-3 pr-4 text-sm font-bold font-mono text-nexus-text">{formatCurrency(pos.value)}</td>
                          <td className="py-3 pr-4 text-sm font-mono text-nexus-text-muted">{formatCurrency(pos.avgPrice * pos.quantity)}</td>
                          <td className={`py-3 pr-4 text-sm font-mono font-bold ${getPnlColor(pos.pnl)}`}>
                            {pos.pnl >= 0 ? '+' : ''}{formatCurrency(pos.pnl)}
                          </td>
                          <td className="py-3 pr-4">
                            <span className={pos.pnlPct >= 0 ? 'nexus-badge-up' : 'nexus-badge-down'}>
                              {formatPercent(pos.pnlPct)}
                            </span>
                          </td>
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-1.5 bg-nexus-border rounded-full overflow-hidden">
                                <div className="h-full bg-nexus-primary/60 rounded-full" style={{ width: `${weight}%` }} />
                              </div>
                              <span className="text-xs text-nexus-text-dim">{weight.toFixed(1)}%</span>
                            </div>
                          </td>
                          <td className="py-3">
                            <button
                              onClick={() => {
                                removePosition(pos.id);
                                toast.success(`Removed ${pos.symbol}`);
                              }}
                              className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-nexus-down/20 text-nexus-text-dim hover:text-nexus-down transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* Performance Tab */}
        {activeTab === 'performance' && (
          <motion.div key="performance" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">
            <div className="nexus-card p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-nexus-text">Portfolio vs Benchmark (1Y)</h3>
                <div className="flex items-center gap-4 text-xs text-nexus-text-dim">
                  <div className="flex items-center gap-1.5"><div className="w-3 h-0.5 bg-nexus-up rounded" /><span>Portfolio</span></div>
                  <div className="flex items-center gap-1.5"><div className="w-3 h-0.5 bg-nexus-secondary rounded" style={{ backgroundImage: 'repeating-linear-gradient(90deg, #7c3aed 0, #7c3aed 4px, transparent 4px, transparent 8px)' }} /><span>S&P 500</span></div>
                </div>
              </div>
              {portfolioHistory.length > 0 && (
                <PortfolioLineChart data={portfolioHistory} showBenchmark height={300} />
              )}
            </div>

            <div className="grid grid-cols-2 gap-5">
              <div className="nexus-card p-5">
                <h3 className="text-sm font-bold text-nexus-text mb-4">Monthly Returns</h3>
                <BarChartComponent data={PERFORMANCE_DATA.map(d => ({ name: d.month, value: d.portfolio }))} height={200} />
              </div>
              <div className="nexus-card p-5">
                <h3 className="text-sm font-bold text-nexus-text mb-4">Performance Metrics</h3>
                <div className="space-y-3">
                  {[
                    { label: 'Total Return', value: formatPercent(portfolio.totalPnlPct), color: 'text-nexus-up' },
                    { label: 'Annualized Return', value: '+18.4%', color: 'text-nexus-up' },
                    { label: 'vs S&P 500', value: '+6.2%', color: 'text-nexus-up' },
                    { label: 'Best Month', value: '+12.8%', color: 'text-nexus-up' },
                    { label: 'Worst Month', value: '-8.4%', color: 'text-nexus-down' },
                    { label: 'Winning Months', value: '7/12', color: 'text-nexus-text' },
                    { label: 'Avg Monthly Return', value: '+1.4%', color: 'text-nexus-up' },
                  ].map(m => (
                    <div key={m.label} className="flex items-center justify-between py-2 border-b border-nexus-border/50">
                      <span className="text-sm text-nexus-text-muted">{m.label}</span>
                      <span className={`text-sm font-bold ${m.color}`}>{m.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Risk Tab */}
        {activeTab === 'risk' && (
          <motion.div key="risk" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">
            <div className="grid grid-cols-2 gap-5">
              <div className="nexus-card p-5">
                <h3 className="text-sm font-bold text-nexus-text mb-4">Risk Metrics</h3>
                <div className="space-y-3">
                  {RISK_METRICS.map(m => (
                    <div key={m.metric} className="flex items-center justify-between py-2 border-b border-nexus-border/50 group hover:bg-nexus-border/10 rounded-lg px-2 -mx-2 transition-colors">
                      <div>
                        <p className="text-sm text-nexus-text">{m.metric}</p>
                        <p className="text-[11px] text-nexus-text-dim">{m.desc}</p>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-bold font-mono ${m.color}`}>{m.value}</p>
                        <p className="text-[11px] text-nexus-text-dim">{m.rating}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="nexus-card p-5">
                <h3 className="text-sm font-bold text-nexus-text mb-4">Portfolio Score Radar</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={RADAR_DATA}>
                    <PolarGrid stroke="#1e2d45" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} />
                    <Radar name="Portfolio" dataKey="value" stroke="#00d4ff" fill="#00d4ff" fillOpacity={0.2} strokeWidth={2} />
                    <Tooltip
                      contentStyle={{ background: '#111827', border: '1px solid #1e2d45', borderRadius: '12px', color: '#e2e8f0', fontSize: 12 }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Drawdown Chart */}
            <div className="nexus-card p-5">
              <h3 className="text-sm font-bold text-nexus-text mb-4">Historical Drawdown</h3>
              {portfolioHistory.length > 0 && (
                <PortfolioLineChart
                  data={portfolioHistory.map(d => ({
                    date: d.date,
                    value: d.value,
                  }))}
                  height={200}
                />
              )}
            </div>
          </motion.div>
        )}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && (
          <motion.div key="analytics" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">
            <div className="grid grid-cols-3 gap-5">
              {/* Position Scatter */}
              <div className="nexus-card p-5 col-span-2">
                <h3 className="text-sm font-bold text-nexus-text mb-1">Risk vs Return Analysis</h3>
                <p className="text-xs text-nexus-text-dim mb-4">Each bubble = 1 position (size = portfolio weight)</p>
                <ResponsiveContainer width="100%" height={260}>
                  <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" strokeOpacity={0.5} />
                    <XAxis dataKey="risk" name="Risk (Volatility)" unit="%" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} label={{ value: 'Volatility %', position: 'insideBottom', fill: '#64748b', fontSize: 11, dy: 10 }} />
                    <YAxis dataKey="return" name="Return" unit="%" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} label={{ value: 'Return %', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11, dx: -10 }} />
                    <ZAxis dataKey="size" range={[40, 400]} />
                    <Tooltip
                      cursor={{ strokeDasharray: '3 3' }}
                      contentStyle={{ background: '#111827', border: '1px solid #1e2d45', borderRadius: '12px', fontSize: 12 }}
                      formatter={(val: any, name: string) => [`${val}%`, name]}
                    />
                    <Scatter
                      name="Positions"
                      data={portfolio.positions.map(p => ({
                        risk: (10 + Math.random() * 25).toFixed(1),
                        return: p.pnlPct.toFixed(1),
                        size: (p.value / portfolio.totalValue) * 100,
                        symbol: p.symbol,
                      }))}
                      fill="#00d4ff"
                      fillOpacity={0.7}
                    />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>

              {/* Correlation Matrix (simplified) */}
              <div className="nexus-card p-5">
                <h3 className="text-sm font-bold text-nexus-text mb-4">Concentration Risk</h3>
                <div className="space-y-3">
                  {portfolio.positions.slice(0, 6).map(pos => {
                    const weight = (pos.value / portfolio.totalValue) * 100;
                    return (
                      <div key={pos.id}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-nexus-text-muted">{pos.symbol}</span>
                          <span className={`font-bold ${weight > 25 ? 'text-nexus-down' : weight > 15 ? 'text-nexus-accent' : 'text-nexus-text'}`}>
                            {weight.toFixed(1)}%
                          </span>
                        </div>
                        <div className="h-2 bg-nexus-border rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${weight > 25 ? 'bg-nexus-down' : weight > 15 ? 'bg-nexus-accent' : 'bg-nexus-primary'}`}
                            style={{ width: `${Math.min(weight * 3, 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  <div className="mt-4 p-3 bg-nexus-bg rounded-xl border border-nexus-border">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertCircle className="w-3.5 h-3.5 text-nexus-accent" />
                      <span className="text-xs font-medium text-nexus-accent">Concentration Warning</span>
                    </div>
                    <p className="text-xs text-nexus-text-dim">
                      BTC-USD represents 24.2% of portfolio. Consider diversifying to reduce single-asset risk.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

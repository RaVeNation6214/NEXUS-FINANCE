'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  ComposedChart,
  Area,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ScatterChart,
  Scatter,
  LineChart,
  Line,
  ReferenceLine,
} from 'recharts';
import {
  TrendingUp,
  Activity,
  DollarSign,
  Shield,
  Zap,
  BarChart2,
  Play,
  Pause,
  AlertTriangle,
  X,
  Brain,
  RefreshCw,
  ChevronRight,
  Layers,
} from 'lucide-react';
import { formatCurrency, formatPercent } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

type StrategyStatus = 'running' | 'paused' | 'review';

interface Strategy {
  id: string;
  name: string;
  allocation: number;
  ytdReturn: number;
  status: StrategyStatus;
  pnl: number;
}

interface Trade {
  time: string;
  strategy: string;
  symbol: string;
  direction: 'BUY' | 'SELL';
  qty: number;
  price: number;
  pnl: number;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const INITIAL_STRATEGIES: Strategy[] = [
  { id: 'momentum', name: 'Momentum',              allocation: 30, ytdReturn:  34.2, status: 'running', pnl:  4_210_000 },
  { id: 'mean-rev', name: 'Mean Reversion',        allocation: 25, ytdReturn:  18.7, status: 'running', pnl:  2_337_500 },
  { id: 'stat-arb', name: 'Statistical Arbitrage', allocation: 20, ytdReturn:  12.1, status: 'paused',  pnl:  1_210_000 },
  { id: 'grid',     name: 'Grid Trading',          allocation: 15, ytdReturn:   9.4, status: 'running', pnl:    705_000 },
  { id: 'macro',    name: 'Macro',                 allocation: 10, ytdReturn:  -3.2, status: 'review',  pnl:   -160_000 },
];

const PIE_COLORS = ['#00d4ff', '#7c3aed', '#00ff88', '#f59e0b', '#ff3366'];

const MONTHLY_PNL = [
  { month: 'Jan', cumulative:  3.1, monthly:  3.1 },
  { month: 'Feb', cumulative:  5.8, monthly:  2.7 },
  { month: 'Mar', cumulative:  4.2, monthly: -1.6 },
  { month: 'Apr', cumulative:  7.9, monthly:  3.7 },
  { month: 'May', cumulative: 11.4, monthly:  3.5 },
  { month: 'Jun', cumulative: 10.1, monthly: -1.3 },
  { month: 'Jul', cumulative: 14.8, monthly:  4.7 },
  { month: 'Aug', cumulative: 17.6, monthly:  2.8 },
  { month: 'Sep', cumulative: 16.2, monthly: -1.4 },
  { month: 'Oct', cumulative: 19.7, monthly:  3.5 },
  { month: 'Nov', cumulative: 22.1, monthly:  2.4 },
  { month: 'Dec', cumulative: 23.4, monthly:  1.3 },
];

const DRAWDOWN_DATA = [
  { t:  1, dd:  0.0 }, { t:  2, dd: -1.2 }, { t:  3, dd: -2.8 },
  { t:  4, dd: -1.5 }, { t:  5, dd: -0.4 }, { t:  6, dd: -3.1 },
  { t:  7, dd: -5.6 }, { t:  8, dd: -8.2 }, { t:  9, dd: -6.4 },
  { t: 10, dd: -4.1 }, { t: 11, dd: -2.3 }, { t: 12, dd: -1.0 },
];

const RECENT_TRADES: Trade[] = [
  { time: '14:32:07', strategy: 'Momentum', symbol: 'NVDA',  direction: 'BUY',  qty:   200, price:  872.50, pnl:  3_420 },
  { time: '14:28:41', strategy: 'Mean Rev', symbol: 'AAPL',  direction: 'SELL', qty:   500, price:  189.34, pnl:  1_870 },
  { time: '14:21:15', strategy: 'Stat Arb', symbol: 'MSFT',  direction: 'BUY',  qty:   300, price:  415.70, pnl:    940 },
  { time: '14:18:02', strategy: 'Grid',     symbol: 'BTC',   direction: 'BUY',  qty:     1, price: 67_400,  pnl:  2_100 },
  { time: '14:11:55', strategy: 'Momentum', symbol: 'META',  direction: 'SELL', qty:   150, price:  524.90, pnl: -1_230 },
  { time: '14:07:33', strategy: 'Macro',    symbol: 'GLD',   direction: 'BUY',  qty: 1_000, price:  188.20, pnl:   -580 },
  { time: '13:59:14', strategy: 'Mean Rev', symbol: 'TSLA',  direction: 'SELL', qty:   400, price:  246.80, pnl:  4_650 },
  { time: '13:52:47', strategy: 'Grid',     symbol: 'ETH',   direction: 'SELL', qty:     5, price:  3_410,  pnl:  1_120 },
  { time: '13:44:20', strategy: 'Stat Arb', symbol: 'GOOGL', direction: 'BUY',  qty:   100, price:  178.60, pnl:    760 },
  { time: '13:38:05', strategy: 'Momentum', symbol: 'AMZN',  direction: 'BUY',  qty:   250, price:  195.40, pnl:  3_080 },
];

const CORRELATION_SYMBOLS = ['MOM', 'MR', 'SA'];
const CORRELATION_MATRIX = [
  [ 1.00,  0.12, -0.08],
  [ 0.12,  1.00,  0.23],
  [-0.08,  0.23,  1.00],
];

const FRONTIER_DATA = [
  { risk:  6.1, ret:  8.2 }, { risk:  7.4, ret: 11.5 }, { risk:  8.9, ret: 14.3 },
  { risk: 10.2, ret: 16.8 }, { risk: 11.8, ret: 18.7 }, { risk: 13.1, ret: 20.1 },
  { risk: 14.6, ret: 21.9 }, { risk: 15.9, ret: 23.0 }, { risk: 17.2, ret: 23.8 },
  { risk: 18.5, ret: 24.1 }, { risk:  9.1, ret: 12.4 }, { risk: 12.3, ret: 17.6 },
  { risk: 16.4, ret: 22.4 }, { risk:  6.8, ret:  7.1 }, { risk: 20.1, ret: 22.9 },
  { risk: 22.4, ret: 21.2 }, { risk: 19.3, ret: 23.5 }, { risk:  7.9, ret: 13.1 },
  { risk: 14.0, ret: 20.6 }, { risk: 11.0, ret: 15.9 },
];

const AI_RECOMMENDATIONS = `**NEXUS AI Rebalancing Analysis**

Based on current market regime (high-momentum, low-dispersion), the following rebalancing actions are recommended:

**Reduce:**
• **Macro** (10% → 5%): Strategy has underperformed YTD (-3.2%). Current macro regime favors risk assets over safe-haven positioning. Reallocate freed capital to high-conviction alpha strategies.
• **Statistical Arbitrage** (20% → 18%): Spread compression in traditional pairs has reduced edge. Maintain core exposure but trim to improve overall portfolio Sharpe.

**Increase:**
• **Momentum** (30% → 35%): Trending regime confirmed across equities and crypto. Strategy is generating 34.2% YTD with manageable drawdowns. Increase position sizing for top signals.
• **Grid Trading** (15% → 17%): Elevated intraday volatility creates favorable conditions for grid capture. Expand grid levels on BTC and ETH.

**Maintain:**
• **Mean Reversion** (25%): Healthy P&L generation (+18.7% YTD). Strategy performing within expected parameters. No changes recommended.

**Risk Considerations:**
- Post-rebalance portfolio VaR (95%): ~$1.08M (9.8% reduction)
- Projected Sharpe improvement: 1.87 → ~2.01
- Estimated execution impact: <0.04% of AUM

*This analysis is generated by NEXUS AI and is for simulation purposes only.*`;

// ─── Sub-components ────────────────────────────────────────────────────────────

function OverviewCard({
  title,
  value,
  sub,
  icon: Icon,
  positive,
  delay,
}: {
  title: string;
  value: string;
  sub: string;
  icon: React.ElementType;
  positive?: boolean;
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="bg-nexus-surface border border-nexus-border rounded-2xl p-5 flex flex-col gap-3"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-nexus-text-dim uppercase tracking-wider">{title}</span>
        <div className="w-8 h-8 rounded-xl bg-nexus-primary/10 border border-nexus-primary/20 flex items-center justify-center">
          <Icon className="w-4 h-4 text-nexus-primary" />
        </div>
      </div>
      <p className="text-2xl font-bold text-nexus-text font-mono">{value}</p>
      <span
        className={`text-xs font-medium ${
          positive === undefined
            ? 'text-nexus-text-muted'
            : positive
            ? 'text-nexus-up'
            : 'text-nexus-down'
        }`}
      >
        {sub}
      </span>
    </motion.div>
  );
}

function StatusBadge({ status }: { status: StrategyStatus }) {
  const map: Record<StrategyStatus, { label: string; cls: string }> = {
    running: { label: 'Running', cls: 'bg-nexus-up/10 text-nexus-up border-nexus-up/20'          },
    paused:  { label: 'Paused',  cls: 'bg-nexus-border text-nexus-text-dim border-nexus-border'   },
    review:  { label: 'Review',  cls: 'bg-nexus-down/10 text-nexus-down border-nexus-down/20'     },
  };
  const { label, cls } = map[status];
  return (
    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${cls}`}>
      {label}
    </span>
  );
}

const ChartTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-nexus-card border border-nexus-border rounded-xl p-3 shadow-xl text-xs">
      {label && <p className="text-nexus-text-dim mb-2 font-medium">{label}</p>}
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-nexus-text-muted">{p.name}:</span>
          <span className="font-bold text-nexus-text">{p.value.toFixed(2)}%</span>
        </div>
      ))}
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function HedgeFundPage() {
  const [strategies, setStrategies] = useState<Strategy[]>(INITIAL_STRATEGIES);
  const [showAIModal, setShowAIModal] = useState(false);
  const [aiLoading, setAILoading] = useState(false);
  const [aiText, setAIText] = useState('');

  const toggleStrategy = useCallback((id: string) => {
    setStrategies((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, status: s.status === 'running' ? ('paused' as StrategyStatus) : ('running' as StrategyStatus) }
          : s
      )
    );
  }, []);

  const updateAllocation = useCallback((id: string, value: number) => {
    setStrategies((prev) => prev.map((s) => (s.id === id ? { ...s, allocation: value } : s)));
  }, []);

  const openAIModal = useCallback(() => {
    setShowAIModal(true);
    setAIText('');
    setAILoading(true);
    setTimeout(() => {
      setAIText(AI_RECOMMENDATIONS);
      setAILoading(false);
    }, 1_600);
  }, []);

  const totalAllocation = strategies.reduce((sum, s) => sum + s.allocation, 0);
  const pieData = strategies.map((s) => ({ name: s.name, value: s.allocation }));

  // Sorted frontier for the dashed reference line
  const frontierSorted = [...FRONTIER_DATA].sort((a, b) => a.risk - b.risk).slice(0, 10);

  return (
    <div className="p-6 space-y-6">

      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold text-nexus-text flex items-center gap-2">
            <Layers className="w-6 h-6 text-nexus-primary" />
            Quant Hedge Fund Simulator
          </h1>
          <p className="text-sm text-nexus-text-dim mt-1">
            Multi-strategy quantitative fund — demo AUM $50M
          </p>
        </div>
        <button
          onClick={openAIModal}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-nexus-primary/10 border border-nexus-primary/30 text-nexus-primary text-sm font-semibold hover:bg-nexus-primary/20 transition-all"
        >
          <Brain className="w-4 h-4" />
          AI Rebalancing
          <ChevronRight className="w-4 h-4" />
        </button>
      </motion.div>

      {/* ── Section 1: Fund Overview Cards ───────────────────────────────── */}
      <div className="grid grid-cols-4 gap-4">
        <OverviewCard
          title="Total AUM"    value="$50.00M"  sub="Demo fund capital"          icon={DollarSign} delay={0.00}
        />
        <OverviewCard
          title="YTD Return"   value="+23.4%"   sub="+$11.70M this year"         icon={TrendingUp} positive delay={0.05}
        />
        <OverviewCard
          title="Sharpe Ratio" value="1.87"     sub="Risk-adjusted performance"  icon={BarChart2}  delay={0.10}
        />
        <OverviewCard
          title="Max Drawdown" value="-8.2%"    sub="Worst peak-to-trough"       icon={Shield}     positive={false} delay={0.15}
        />
      </div>

      {/* ── Section 2 + 3: Strategy Allocation + Performance Chart ───────── */}
      <div className="grid grid-cols-3 gap-6">

        {/* Strategy Allocation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.20 }}
          className="bg-nexus-surface border border-nexus-border rounded-2xl p-5"
        >
          <h2 className="text-base font-bold text-nexus-text mb-1">Strategy Allocation</h2>
          <p className="text-xs text-nexus-text-dim mb-4">By capital deployed</p>

          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={80}
                paddingAngle={3}
                dataKey="value"
              >
                {pieData.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: '#0f1923',
                  border: '1px solid #1e2d45',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#e2e8f0',
                }}
                formatter={(v: number) => [`${v}%`, 'Allocation']}
              />
            </PieChart>
          </ResponsiveContainer>

          <div className="space-y-2 mt-2">
            {strategies.map((s, i) => (
              <div key={s.id} className="flex items-center gap-2 text-xs">
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ background: PIE_COLORS[i % PIE_COLORS.length] }}
                />
                <span className="flex-1 text-nexus-text-muted truncate">{s.name}</span>
                <span className="font-mono text-nexus-text w-8 text-right">{s.allocation}%</span>
                <span
                  className={`w-14 text-right font-mono ${
                    s.ytdReturn >= 0 ? 'text-nexus-up' : 'text-nexus-down'
                  }`}
                >
                  {formatPercent(s.ytdReturn)}
                </span>
                <StatusBadge status={s.status} />
              </div>
            ))}
          </div>
        </motion.div>

        {/* Performance Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="col-span-2 bg-nexus-surface border border-nexus-border rounded-2xl p-5"
        >
          <h2 className="text-base font-bold text-nexus-text mb-1">Fund Performance</h2>
          <p className="text-xs text-nexus-text-dim mb-4">Cumulative &amp; monthly returns (YTD)</p>

          <ResponsiveContainer width="100%" height={240}>
            <ComposedChart data={MONTHLY_PNL} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="perfGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#00d4ff" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#00d4ff" stopOpacity={0.0}  />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => `${v}%`}
              />
              <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#1e2d45', strokeWidth: 1 }} />
              <ReferenceLine y={0} stroke="#1e2d45" />
              <Area
                type="monotone"
                dataKey="cumulative"
                name="Cumulative"
                stroke="#00d4ff"
                strokeWidth={2}
                fill="url(#perfGrad)"
              />
              <Bar dataKey="monthly" name="Monthly" radius={[3, 3, 0, 0]} maxBarSize={22}>
                {MONTHLY_PNL.map((d, i) => (
                  <Cell key={i} fill={d.monthly >= 0 ? '#00ff88' : '#ff3366'} />
                ))}
              </Bar>
            </ComposedChart>
          </ResponsiveContainer>

          <div className="flex items-center gap-5 mt-3 pl-2">
            {[
              { color: '#00d4ff', label: 'Cumulative Return' },
              { color: '#00ff88', label: 'Positive Month'   },
              { color: '#ff3366', label: 'Negative Month'   },
            ].map(({ color, label }) => (
              <div key={label} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ background: color }} />
                <span className="text-xs text-nexus-text-dim">{label}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* ── Section 4: Risk Engine ────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.30 }}
        className="bg-nexus-surface border border-nexus-border rounded-2xl p-5"
      >
        <h2 className="text-base font-bold text-nexus-text mb-1">Risk Engine</h2>
        <p className="text-xs text-nexus-text-dim mb-5">Real-time portfolio risk metrics</p>

        <div className="grid grid-cols-4 gap-5">

          {/* VaR */}
          <div className="bg-nexus-card border border-nexus-border rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-nexus-primary" />
              <span className="text-xs font-semibold text-nexus-text-dim uppercase tracking-wide">
                Value at Risk (95%)
              </span>
            </div>
            <p className="text-2xl font-bold text-nexus-text font-mono">$1.20M</p>
            <p className="text-xs text-nexus-text-dim">2.4% of AUM — 1-day horizon</p>
            <div className="h-1.5 rounded-full bg-nexus-border overflow-hidden">
              <div className="h-full w-[24%] rounded-full bg-nexus-primary" />
            </div>
          </div>

          {/* Beta */}
          <div className="bg-nexus-card border border-nexus-border rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-nexus-secondary" />
              <span className="text-xs font-semibold text-nexus-text-dim uppercase tracking-wide">
                Beta vs SPY
              </span>
            </div>
            <p className="text-2xl font-bold text-nexus-text font-mono">0.73</p>
            <p className="text-xs text-nexus-text-dim">Low market correlation</p>
            <div className="h-1.5 rounded-full bg-nexus-border overflow-hidden">
              <div className="h-full w-[73%] rounded-full bg-nexus-secondary" />
            </div>
          </div>

          {/* Volatility */}
          <div className="bg-nexus-card border border-nexus-border rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-nexus-up" />
              <span className="text-xs font-semibold text-nexus-text-dim uppercase tracking-wide">
                Annualized Vol
              </span>
            </div>
            <p className="text-2xl font-bold text-nexus-text font-mono">14.2%</p>
            <p className="text-xs text-nexus-text-dim">30-day realized volatility</p>
            <div className="h-1.5 rounded-full bg-nexus-border overflow-hidden">
              <div className="h-full w-[42%] rounded-full bg-nexus-up" />
            </div>
          </div>

          {/* Correlation heatmap */}
          <div className="bg-nexus-card border border-nexus-border rounded-xl p-4">
            <span className="text-xs font-semibold text-nexus-text-dim uppercase tracking-wide block mb-3">
              Correlation Matrix
            </span>
            <div className="space-y-1">
              <div className="grid grid-cols-4 gap-1 text-[10px]">
                <span />
                {CORRELATION_SYMBOLS.map((sym) => (
                  <span key={sym} className="text-center font-bold text-nexus-text-muted">{sym}</span>
                ))}
              </div>
              {CORRELATION_MATRIX.map((row, ri) => (
                <div key={ri} className="grid grid-cols-4 gap-1">
                  <span className="text-[10px] font-bold text-nexus-text-muted flex items-center">
                    {CORRELATION_SYMBOLS[ri]}
                  </span>
                  {row.map((val, ci) => (
                    <div
                      key={ci}
                      className="rounded text-center text-[10px] font-mono py-1"
                      style={{
                        background:
                          ri === ci
                            ? 'rgba(0,212,255,0.15)'
                            : val > 0
                            ? `rgba(0,255,136,${Math.abs(val) * 0.4})`
                            : `rgba(255,51,102,${Math.abs(val) * 0.4})`,
                        color: ri === ci ? '#00d4ff' : val > 0 ? '#00ff88' : '#ff3366',
                      }}
                    >
                      {val.toFixed(2)}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Drawdown chart */}
        <div className="mt-5 bg-nexus-card border border-nexus-border rounded-xl p-4">
          <p className="text-xs font-semibold text-nexus-text-dim uppercase tracking-wide mb-3">
            Drawdown Profile (YTD)
          </p>
          <ResponsiveContainer width="100%" height={90}>
            <LineChart data={DRAWDOWN_DATA} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" vertical={false} />
              <XAxis dataKey="t" hide />
              <YAxis
                tick={{ fontSize: 10, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => `${v}%`}
              />
              <Tooltip
                contentStyle={{
                  background: '#0f1923',
                  border: '1px solid #1e2d45',
                  borderRadius: '10px',
                  fontSize: '11px',
                  color: '#e2e8f0',
                }}
                formatter={(v: number) => [`${v.toFixed(1)}%`, 'Drawdown']}
                labelFormatter={() => ''}
              />
              <ReferenceLine y={0} stroke="#1e2d45" strokeDasharray="4 4" />
              <Line
                type="monotone"
                dataKey="dd"
                stroke="#ff3366"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* ── Section 5: Execution Engine ───────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="bg-nexus-surface border border-nexus-border rounded-2xl p-5"
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-bold text-nexus-text">Execution Engine</h2>
            <p className="text-xs text-nexus-text-dim mt-0.5">Simulated recent fills</p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-nexus-up">
            <span className="w-1.5 h-1.5 rounded-full bg-nexus-up animate-pulse" />
            Live simulation
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-nexus-border">
                {['Time', 'Strategy', 'Symbol', 'Direction', 'Qty', 'Price', 'PnL'].map((h) => (
                  <th
                    key={h}
                    className="text-left text-xs font-medium text-nexus-text-dim uppercase tracking-wider pb-3 pr-4 last:pr-0"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {RECENT_TRADES.map((trade, i) => (
                <motion.tr
                  key={i}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.05 }}
                  className="border-b border-nexus-border/40 hover:bg-nexus-border/20 transition-colors"
                >
                  <td className="py-3 pr-4 font-mono text-xs text-nexus-text-dim">{trade.time}</td>
                  <td className="py-3 pr-4 text-xs text-nexus-text-muted font-medium">{trade.strategy}</td>
                  <td className="py-3 pr-4 font-mono font-bold text-nexus-text">{trade.symbol}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-md border ${
                        trade.direction === 'BUY'
                          ? 'bg-nexus-up/10 text-nexus-up border-nexus-up/20'
                          : 'bg-nexus-down/10 text-nexus-down border-nexus-down/20'
                      }`}
                    >
                      {trade.direction}
                    </span>
                  </td>
                  <td className="py-3 pr-4 font-mono text-nexus-text">{trade.qty}</td>
                  <td className="py-3 pr-4 font-mono text-nexus-text-muted">
                    {formatCurrency(trade.price)}
                  </td>
                  <td className="py-3">
                    <span
                      className={`font-mono text-sm font-bold ${
                        trade.pnl >= 0 ? 'text-nexus-up' : 'text-nexus-down'
                      }`}
                    >
                      {trade.pnl >= 0 ? '+' : ''}{formatCurrency(trade.pnl)}
                    </span>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* ── Section 6: Strategy Controls ──────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.40 }}
        className="bg-nexus-surface border border-nexus-border rounded-2xl p-5"
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-bold text-nexus-text">Strategy Controls</h2>
            <p className="text-xs text-nexus-text-dim mt-0.5">
              Total allocation:{' '}
              <span className={totalAllocation === 100 ? 'text-nexus-up font-bold' : 'text-nexus-down font-bold'}>
                {totalAllocation}%
              </span>
              {totalAllocation !== 100 && (
                <span className="ml-2 text-nexus-down">— adjust to reach 100%</span>
              )}
            </p>
          </div>
          {totalAllocation !== 100 && (
            <div className="flex items-center gap-1.5 text-xs text-nexus-down">
              <AlertTriangle className="w-3.5 h-3.5" />
              Allocation mismatch
            </div>
          )}
        </div>

        <div className="space-y-3">
          {strategies.map((s, i) => (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-nexus-card border border-nexus-border rounded-xl p-4 grid grid-cols-12 gap-4 items-center"
            >
              {/* Toggle button */}
              <div className="col-span-1 flex justify-center">
                <button
                  onClick={() => toggleStrategy(s.id)}
                  title={s.status === 'running' ? 'Pause strategy' : 'Start strategy'}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all border ${
                    s.status === 'running'
                      ? 'bg-nexus-up/10 border-nexus-up/30 text-nexus-up hover:bg-nexus-up/20'
                      : 'bg-nexus-border/50 border-nexus-border text-nexus-text-dim hover:border-nexus-border-light'
                  }`}
                >
                  {s.status === 'running' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
              </div>

              {/* Name + status */}
              <div className="col-span-3 flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-nexus-text">{s.name}</span>
                <StatusBadge status={s.status} />
              </div>

              {/* Allocation slider */}
              <div className="col-span-5 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-nexus-text-dim">Allocation</span>
                  <span className="font-mono font-bold text-nexus-text">{s.allocation}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={s.allocation}
                  onChange={(e) => updateAllocation(s.id, Number(e.target.value))}
                  className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-nexus-primary"
                  style={{
                    background: `linear-gradient(to right, #00d4ff ${s.allocation}%, #1e2d45 ${s.allocation}%)`,
                  }}
                />
              </div>

              {/* YTD PnL */}
              <div className="col-span-3 text-right">
                <p className="text-xs text-nexus-text-dim mb-0.5">YTD P&amp;L</p>
                <p
                  className={`text-sm font-bold font-mono ${
                    s.pnl >= 0 ? 'text-nexus-up' : 'text-nexus-down'
                  }`}
                >
                  {s.pnl >= 0 ? '+' : ''}{formatCurrency(s.pnl, 'USD', true)}
                </p>
                <p
                  className={`text-xs font-mono ${
                    s.ytdReturn >= 0 ? 'text-nexus-up' : 'text-nexus-down'
                  }`}
                >
                  {formatPercent(s.ytdReturn)}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* ── Section 7: Efficient Frontier ─────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
        className="bg-nexus-surface border border-nexus-border rounded-2xl p-5"
      >
        <h2 className="text-base font-bold text-nexus-text mb-1">Efficient Frontier</h2>
        <p className="text-xs text-nexus-text-dim mb-4">
          Risk vs. return across simulated portfolio allocations (20 sample points)
        </p>

        <ResponsiveContainer width="100%" height={300}>
          <ScatterChart margin={{ top: 10, right: 20, left: -10, bottom: 20 }}>
            <defs>
              <radialGradient id="dotGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%"   stopColor="#00d4ff" stopOpacity={0.9} />
                <stop offset="100%" stopColor="#7c3aed" stopOpacity={0.5} />
              </radialGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" />
            <XAxis
              dataKey="risk"
              name="Risk"
              type="number"
              domain={[5, 25]}
              tick={{ fontSize: 11, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
              label={{
                value: 'Annualized Risk (%)',
                position: 'insideBottom',
                offset: -10,
                fontSize: 11,
                fill: '#64748b',
              }}
            />
            <YAxis
              dataKey="ret"
              name="Return"
              type="number"
              domain={[5, 27]}
              tick={{ fontSize: 11, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
              label={{
                value: 'Expected Return (%)',
                angle: -90,
                position: 'insideLeft',
                offset: 15,
                fontSize: 11,
                fill: '#64748b',
              }}
            />
            <Tooltip
              cursor={{ strokeDasharray: '3 3', stroke: '#1e2d45' }}
              contentStyle={{
                background: '#0f1923',
                border: '1px solid #1e2d45',
                borderRadius: '12px',
                fontSize: '12px',
                color: '#e2e8f0',
              }}
              formatter={(value: number, name: string) => [`${value.toFixed(1)}%`, name]}
            />
            {/* All 20 scatter points */}
            <Scatter data={FRONTIER_DATA} fill="url(#dotGrad)">
              {FRONTIER_DATA.map((entry, i) => {
                const t = i / (FRONTIER_DATA.length - 1);
                const r = Math.round(t * 124);
                const g = Math.round(212 * (1 - t));
                const b = 255;
                return <Cell key={i} fill={`rgba(${r},${g},${b},0.85)`} />;
              })}
            </Scatter>
            {/* Frontier approximation line */}
            <Scatter
              data={frontierSorted}
              line={{ stroke: '#00d4ff', strokeWidth: 2, strokeDasharray: '6 3' }}
              lineJointType="monotoneX"
              fill="transparent"
              shape={() => null as unknown as React.ReactElement}
            />
          </ScatterChart>
        </ResponsiveContainer>

        <div className="flex items-center gap-5 mt-3 pl-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-nexus-primary" />
            <span className="text-xs text-nexus-text-dim">Low-risk allocations</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-nexus-secondary" />
            <span className="text-xs text-nexus-text-dim">High-risk allocations</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block w-6"
              style={{ borderTop: '2px dashed #00d4ff', marginTop: '1px' }}
            />
            <span className="text-xs text-nexus-text-dim">Frontier curve</span>
          </div>
        </div>
      </motion.div>

      {/* ── Section 8: AI Rebalancing Modal ───────────────────────────────── */}
      <AnimatePresence>
        {showAIModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(6px)' }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowAIModal(false);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 20 }}
              transition={{ type: 'spring', stiffness: 300, damping: 28 }}
              className="bg-nexus-surface border border-nexus-border rounded-2xl p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto"
            >
              {/* Modal header */}
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-nexus-primary/10 border border-nexus-primary/20 flex items-center justify-center">
                    <Brain className="w-5 h-5 text-nexus-primary" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-nexus-text">AI Portfolio Rebalancing</h3>
                    <p className="text-xs text-nexus-text-dim">Powered by NEXUS AI (Gemini backend)</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={openAIModal}
                    title="Regenerate"
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-nexus-text-dim hover:text-nexus-text hover:bg-nexus-border transition-all"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setShowAIModal(false)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-nexus-text-dim hover:text-nexus-text hover:bg-nexus-border transition-all"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Loading state */}
              {aiLoading ? (
                <div className="flex flex-col items-center justify-center py-14 gap-4">
                  <div className="relative w-12 h-12">
                    <div className="absolute inset-0 rounded-full border-2 border-nexus-primary/20" />
                    <div className="absolute inset-0 rounded-full border-2 border-nexus-primary border-t-transparent animate-spin" />
                  </div>
                  <p className="text-sm text-nexus-text-muted">Analyzing portfolio…</p>
                  <p className="text-xs text-nexus-text-dim">Running factor models and regime detection</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {aiText.split('\n').filter(Boolean).map((line, i) => {
                    if (/^\*\*[^*]+\*\*$/.test(line)) {
                      return (
                        <h4 key={i} className="text-sm font-bold text-nexus-text mt-4 first:mt-0">
                          {line.replace(/\*\*/g, '')}
                        </h4>
                      );
                    }
                    if (line.startsWith('•')) {
                      const parts = line.slice(1).trim().split(/(\*\*[^*]+\*\*)/);
                      return (
                        <div key={i} className="flex gap-2 text-sm text-nexus-text-muted">
                          <span className="text-nexus-primary flex-shrink-0 mt-0.5">•</span>
                          <span>
                            {parts.map((part, pi) =>
                              /^\*\*[^*]+\*\*$/.test(part) ? (
                                <strong key={pi} className="text-nexus-text font-semibold">
                                  {part.replace(/\*\*/g, '')}
                                </strong>
                              ) : (
                                part
                              )
                            )}
                          </span>
                        </div>
                      );
                    }
                    if (line.startsWith('-')) {
                      return (
                        <p key={i} className="text-xs text-nexus-text-muted pl-4">
                          {line}
                        </p>
                      );
                    }
                    if (line.startsWith('*')) {
                      return (
                        <p key={i} className="text-xs text-nexus-text-dim italic border-t border-nexus-border pt-3 mt-3">
                          {line.replace(/\*/g, '')}
                        </p>
                      );
                    }
                    return (
                      <p key={i} className="text-sm text-nexus-text-muted">
                        {line}
                      </p>
                    );
                  })}

                  {/* Action buttons */}
                  <div className="flex items-center gap-3 pt-4 border-t border-nexus-border mt-4">
                    <button
                      onClick={() => setShowAIModal(false)}
                      className="flex-1 py-2.5 rounded-xl bg-nexus-primary/10 border border-nexus-primary/30 text-nexus-primary text-sm font-semibold hover:bg-nexus-primary/20 transition-all"
                    >
                      Apply Recommendations
                    </button>
                    <button
                      onClick={() => setShowAIModal(false)}
                      className="px-5 py-2.5 rounded-xl border border-nexus-border text-nexus-text-muted text-sm hover:text-nexus-text hover:border-nexus-border-light transition-all"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

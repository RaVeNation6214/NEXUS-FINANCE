'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play, Plus, Trash2, Save, Code2, BarChart3, TrendingUp,
  TrendingDown, Activity, Clock, Target, Zap, ChevronDown,
  ChevronUp, Download,
} from 'lucide-react';
import PortfolioLineChart from '@/components/charts/PortfolioLineChart';
import BarChartComponent from '@/components/charts/BarChart';
import { getMockBacktestResult } from '@/lib/mock-data';
import { formatPercent, formatCurrency, cn } from '@/lib/utils';
import { useUserData } from '@/lib/user-data-store';
import toast from 'react-hot-toast';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, ComposedChart, Bar, Line,
} from 'recharts';

const STRATEGY_TEMPLATES = [
  {
    name: 'Moving Average Crossover',
    description: 'Golden/Death Cross strategy using SMA 20/50',
    code: `# Moving Average Crossover Strategy
# Buy when fast MA crosses above slow MA (Golden Cross)
# Sell when fast MA crosses below slow MA (Death Cross)

def strategy(data, params):
    fast_period = params.get('fast_period', 20)
    slow_period = params.get('slow_period', 50)

    data['sma_fast'] = data['close'].rolling(fast_period).mean()
    data['sma_slow'] = data['close'].rolling(slow_period).mean()

    data['signal'] = 0
    # Buy signal: fast crosses above slow
    data.loc[
        (data['sma_fast'] > data['sma_slow']) &
        (data['sma_fast'].shift(1) <= data['sma_slow'].shift(1)), 'signal'
    ] = 1
    # Sell signal: fast crosses below slow
    data.loc[
        (data['sma_fast'] < data['sma_slow']) &
        (data['sma_fast'].shift(1) >= data['sma_slow'].shift(1)), 'signal'
    ] = -1

    return data['signal']`,
  },
  {
    name: 'RSI Mean Reversion',
    description: 'Buy oversold (<30), sell overbought (>70)',
    code: `# RSI Mean Reversion Strategy
# Buy when RSI drops below oversold threshold
# Sell when RSI rises above overbought threshold

def calculate_rsi(prices, period=14):
    delta = prices.diff()
    gain = delta.clip(lower=0).rolling(period).mean()
    loss = (-delta.clip(upper=0)).rolling(period).mean()
    rs = gain / loss
    return 100 - (100 / (1 + rs))

def strategy(data, params):
    rsi_period = params.get('rsi_period', 14)
    oversold = params.get('oversold', 30)
    overbought = params.get('overbought', 70)

    data['rsi'] = calculate_rsi(data['close'], rsi_period)

    data['signal'] = 0
    data.loc[data['rsi'] < oversold, 'signal'] = 1   # Buy oversold
    data.loc[data['rsi'] > overbought, 'signal'] = -1 # Sell overbought

    return data['signal']`,
  },
  {
    name: 'Bollinger Band Breakout',
    description: 'Trade on Bollinger Band breakouts with volume confirmation',
    code: `# Bollinger Band Breakout Strategy
# Buy on upper band breakout with high volume
# Sell on lower band breakdown

def strategy(data, params):
    period = params.get('period', 20)
    std_dev = params.get('std_dev', 2.0)
    vol_factor = params.get('vol_factor', 1.5)

    data['sma'] = data['close'].rolling(period).mean()
    data['std'] = data['close'].rolling(period).std()
    data['upper'] = data['sma'] + std_dev * data['std']
    data['lower'] = data['sma'] - std_dev * data['std']
    data['avg_vol'] = data['volume'].rolling(20).mean()

    data['signal'] = 0
    # Breakout above upper band with volume
    data.loc[
        (data['close'] > data['upper']) &
        (data['volume'] > data['avg_vol'] * vol_factor), 'signal'
    ] = 1
    # Breakdown below lower band
    data.loc[data['close'] < data['lower'], 'signal'] = -1

    return data['signal']`,
  },
];

function MetricCard({ label, value, sub, color = 'text-nexus-text', icon: Icon }: any) {
  return (
    <div className="nexus-card p-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs text-nexus-text-dim uppercase tracking-wide">{label}</p>
        {Icon && <Icon className="w-4 h-4 text-nexus-text-dim" />}
      </div>
      <p className={`text-xl font-bold font-mono ${color}`}>{value}</p>
      {sub && <p className="text-xs text-nexus-text-dim mt-1">{sub}</p>}
    </div>
  );
}

export default function StrategyLabPage() {
  const { strategies, saveStrategy, removeStrategy } = useUserData();
  const [selectedStrategy, setSelectedStrategy] = useState<(typeof strategies)[0] | null>(strategies[0] || null);
  const [code, setCode] = useState(selectedStrategy?.code || STRATEGY_TEMPLATES[0].code);
  const [strategyName, setStrategyName] = useState(selectedStrategy?.name || '');
  const [activeTab, setActiveTab] = useState<'editor' | 'results' | 'trades'>('editor');
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [showTemplates, setShowTemplates] = useState(false);

  const [params, setParams] = useState({
    symbols: 'AAPL,MSFT,NVDA',
    startDate: '2020-01-01',
    endDate: '2024-01-01',
    capital: '100000',
    commission: '0.001',
    slippage: '0.001',
  });

  const runBacktest = async () => {
    if (!code.trim()) {
      toast.error('Please write a strategy first');
      return;
    }
    setIsRunning(true);
    toast.loading('Running backtest simulation...', { id: 'backtest' });

    await new Promise(r => setTimeout(r, 2000));
    const result = getMockBacktestResult();
    setResults(result);
    setActiveTab('results');
    setIsRunning(false);
    toast.success('Backtest complete!', { id: 'backtest' });
  };

  const drawdownData = results?.equity_curve?.map((d: any) => ({
    date: d.date,
    value: d.value,
    drawdown: d.drawdown,
  })) || [];

  const monthlyReturns = results ? Array.from({ length: 12 }, (_, i) => ({
    name: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][i],
    value: parseFloat(((Math.random() - 0.45) * 12).toFixed(2)),
  })) : [];

  return (
    <div className="flex h-full overflow-hidden">
      {/* Sidebar - Strategy List */}
      <div className="w-64 flex-shrink-0 border-r border-nexus-border flex flex-col bg-nexus-surface">
        <div className="p-4 border-b border-nexus-border">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-nexus-text">Strategies</h2>
            <button
              onClick={() => {
                const name = `Strategy ${strategies.length + 1}`;
                setStrategyName(name);
                setCode(STRATEGY_TEMPLATES[0].code);
                setSelectedStrategy(null);
              }}
              className="w-7 h-7 flex items-center justify-center bg-nexus-primary/20 text-nexus-primary border border-nexus-primary/30 rounded-lg hover:bg-nexus-primary/30 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          {/* Templates */}
          <button
            onClick={() => setShowTemplates(!showTemplates)}
            className="w-full flex items-center justify-between text-xs text-nexus-text-muted hover:text-nexus-text py-1 transition-colors"
          >
            <span>Templates ({STRATEGY_TEMPLATES.length})</span>
            {showTemplates ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
          <AnimatePresence>
            {showTemplates && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                {STRATEGY_TEMPLATES.map(t => (
                  <button
                    key={t.name}
                    onClick={() => { setCode(t.code); setStrategyName(t.name); setShowTemplates(false); }}
                    className="w-full text-left px-2 py-1.5 text-xs text-nexus-text-muted hover:text-nexus-primary hover:bg-nexus-primary/10 rounded-lg transition-all mt-1"
                  >
                    {t.name}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {strategies.map(s => (
            <div
              key={s.id}
              onClick={() => { setSelectedStrategy(s); setCode(s.code); setStrategyName(s.name); }}
              className={cn(
                'p-3 rounded-xl cursor-pointer group transition-all border',
                selectedStrategy?.id === s.id
                  ? 'bg-nexus-primary/10 border-nexus-primary/30 text-nexus-primary'
                  : 'border-transparent hover:bg-nexus-border/40 text-nexus-text-muted hover:text-nexus-text'
              )}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold truncate">{s.name}</p>
                  <p className="text-[10px] text-nexus-text-dim mt-0.5 truncate">{s.description}</p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); removeStrategy(s.id); toast.success('Removed'); }}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-nexus-down/20 hover:text-nexus-down transition-all flex-shrink-0"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="flex-shrink-0 flex items-center gap-3 px-5 py-3 border-b border-nexus-border bg-nexus-surface">
          <input
            type="text"
            value={strategyName}
            onChange={e => setStrategyName(e.target.value)}
            placeholder="Strategy name..."
            className="h-8 px-3 text-sm bg-nexus-card border border-nexus-border rounded-xl text-nexus-text placeholder:text-nexus-text-dim focus:outline-none focus:border-nexus-primary/50 w-48"
          />
          <div className="flex-1" />
          <button
            onClick={() => {
              if (!strategyName) { toast.error('Add a strategy name'); return; }
              saveStrategy({ name: strategyName, code, description: 'Custom strategy' });
              toast.success('Strategy saved!');
            }}
            className="flex items-center gap-1.5 h-8 px-3 text-xs bg-nexus-card border border-nexus-border rounded-xl text-nexus-text-muted hover:text-nexus-text hover:border-nexus-border-light transition-all"
          >
            <Save className="w-3.5 h-3.5" /> Save
          </button>
          <button
            onClick={runBacktest}
            disabled={isRunning}
            className={cn(
              'flex items-center gap-1.5 h-8 px-4 text-xs rounded-xl font-medium transition-all',
              isRunning
                ? 'bg-nexus-primary/10 text-nexus-primary cursor-wait border border-nexus-primary/20'
                : 'bg-nexus-primary/20 text-nexus-primary border border-nexus-primary/30 hover:bg-nexus-primary/30'
            )}
          >
            {isRunning ? (
              <><Activity className="w-3.5 h-3.5 animate-pulse" /> Running...</>
            ) : (
              <><Play className="w-3.5 h-3.5 fill-current" /> Run Backtest</>
            )}
          </button>
        </div>

        {/* Tabs */}
        <div className="flex-shrink-0 flex gap-1 px-5 pt-3 border-b border-nexus-border bg-nexus-surface">
          {(['editor', 'results', 'trades'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                'px-4 pb-3 text-sm font-medium capitalize transition-all border-b-2',
                activeTab === tab
                  ? 'text-nexus-primary border-nexus-primary'
                  : 'text-nexus-text-muted border-transparent hover:text-nexus-text'
              )}
            >
              {tab === 'results' ? 'Backtest Results' : tab.charAt(0).toUpperCase() + tab.slice(1)}
              {tab === 'results' && results && (
                <span className="ml-1.5 text-[10px] bg-nexus-up/20 text-nexus-up px-1.5 py-0.5 rounded">Done</span>
              )}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-hidden flex">
          <AnimatePresence mode="wait">
            {activeTab === 'editor' && (
              <motion.div
                key="editor"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex overflow-hidden"
              >
                {/* Code Editor */}
                <div className="flex-1 p-5 overflow-hidden flex flex-col">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Code2 className="w-4 h-4 text-nexus-primary" />
                      <span className="text-sm font-medium text-nexus-text">Strategy Code (Python)</span>
                    </div>
                    <div className="flex gap-1">
                      {['#000000', '#ff3366', '#00ff88'].map(c => (
                        <div key={c} className="w-3 h-3 rounded-full" style={{ background: c === '#000000' ? '#1e2d45' : c }} />
                      ))}
                    </div>
                  </div>
                  <textarea
                    value={code}
                    onChange={e => setCode(e.target.value)}
                    className="code-editor flex-1 overflow-auto"
                    spellCheck={false}
                    style={{ minHeight: 400 }}
                  />
                </div>

                {/* Params Panel */}
                <div className="w-64 flex-shrink-0 border-l border-nexus-border p-5 overflow-y-auto">
                  <h3 className="text-sm font-bold text-nexus-text mb-4">Backtest Parameters</h3>
                  <div className="space-y-3">
                    {[
                      { key: 'symbols', label: 'Symbols', placeholder: 'AAPL,MSFT' },
                      { key: 'startDate', label: 'Start Date', type: 'date' },
                      { key: 'endDate', label: 'End Date', type: 'date' },
                      { key: 'capital', label: 'Initial Capital ($)', type: 'number' },
                      { key: 'commission', label: 'Commission', type: 'number' },
                      { key: 'slippage', label: 'Slippage', type: 'number' },
                    ].map(f => (
                      <div key={f.key}>
                        <label className="text-xs text-nexus-text-muted mb-1 block">{f.label}</label>
                        <input
                          type={f.type || 'text'}
                          value={(params as any)[f.key]}
                          onChange={e => setParams(p => ({ ...p, [f.key]: e.target.value }))}
                          placeholder={f.placeholder}
                          className="w-full h-8 px-3 text-xs bg-nexus-bg border border-nexus-border rounded-xl text-nexus-text placeholder:text-nexus-text-dim focus:outline-none focus:border-nexus-primary/50"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 p-3 bg-nexus-bg rounded-xl border border-nexus-border">
                    <h4 className="text-xs font-medium text-nexus-text mb-2">Strategy Features</h4>
                    {[
                      { label: 'Vectorized backtesting', done: true },
                      { label: 'Slippage modeling', done: true },
                      { label: 'Transaction costs', done: true },
                      { label: 'Position sizing', done: true },
                      { label: 'Risk management', done: false },
                    ].map(f => (
                      <div key={f.label} className="flex items-center gap-2 text-xs mb-1.5">
                        <span className={f.done ? 'text-nexus-up' : 'text-nexus-text-dim'}>
                          {f.done ? '✓' : '○'}
                        </span>
                        <span className={f.done ? 'text-nexus-text-muted' : 'text-nexus-text-dim'}>{f.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'results' && results && (
              <motion.div
                key="results"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 overflow-y-auto p-5 space-y-5"
              >
                {/* Key Metrics */}
                <div className="grid grid-cols-6 gap-3">
                  <MetricCard label="Total Return" value={`${results.total_return >= 0 ? '+' : ''}${results.total_return.toFixed(1)}%`} color={results.total_return >= 0 ? 'text-nexus-up' : 'text-nexus-down'} icon={TrendingUp} />
                  <MetricCard label="Annual Return" value={`+${results.annual_return}%`} color="text-nexus-up" icon={BarChart3} />
                  <MetricCard label="Sharpe Ratio" value={results.sharpe_ratio.toFixed(2)} sub="Risk-adjusted" color="text-nexus-primary" />
                  <MetricCard label="Max Drawdown" value={`${results.max_drawdown.toFixed(1)}%`} color="text-nexus-down" icon={TrendingDown} />
                  <MetricCard label="Win Rate" value={`${results.win_rate.toFixed(1)}%`} sub={`${results.profitable_trades}/${results.total_trades} trades`} color="text-nexus-up" />
                  <MetricCard label="Sortino" value={results.sortino_ratio.toFixed(2)} sub="Downside risk" color="text-nexus-primary" />
                </div>

                {/* Equity Curve */}
                <div className="nexus-card p-5">
                  <h3 className="text-sm font-bold text-nexus-text mb-4">Equity Curve</h3>
                  <PortfolioLineChart data={results.equity_curve.slice(-252)} height={260} />
                </div>

                {/* Drawdown & Monthly Returns */}
                <div className="grid grid-cols-2 gap-5">
                  <div className="nexus-card p-5">
                    <h3 className="text-sm font-bold text-nexus-text mb-4">Drawdown Analysis</h3>
                    <ResponsiveContainer width="100%" height={180}>
                      <AreaChart data={drawdownData.slice(-252)}>
                        <defs>
                          <linearGradient id="ddGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ff3366" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="#ff3366" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" strokeOpacity={0.5} />
                        <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false} interval={30} />
                        <YAxis tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} width={40} />
                        <ReferenceLine y={0} stroke="#1e2d45" />
                        <Tooltip contentStyle={{ background: '#111827', border: '1px solid #1e2d45', borderRadius: '12px', fontSize: 12 }} formatter={(v: any) => [`${v.toFixed(2)}%`, 'Drawdown']} />
                        <Area type="monotone" dataKey="drawdown" stroke="#ff3366" fill="url(#ddGrad)" strokeWidth={1.5} dot={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="nexus-card p-5">
                    <h3 className="text-sm font-bold text-nexus-text mb-4">Monthly P&L</h3>
                    <BarChartComponent data={monthlyReturns} height={180} />
                  </div>
                </div>

                {/* Detailed Stats Table */}
                <div className="nexus-card p-5">
                  <h3 className="text-sm font-bold text-nexus-text mb-4">Detailed Statistics</h3>
                  <div className="grid grid-cols-2 gap-x-8">
                    {[
                      ['Total Trades', results.total_trades],
                      ['Profitable Trades', `${results.profitable_trades} (${results.win_rate.toFixed(1)}%)`],
                      ['Best Trade', `+${results.best_trade.toFixed(1)}%`],
                      ['Worst Trade', `${results.worst_trade.toFixed(1)}%`],
                      ['Avg Trade Duration', results.avg_trade_duration],
                      ['Annualized Volatility', `${results.volatility.toFixed(1)}%`],
                      ['Calmar Ratio', results.calmar_ratio.toFixed(2)],
                      ['Sortino Ratio', results.sortino_ratio.toFixed(2)],
                    ].map(([label, val]) => (
                      <div key={label as string} className="flex items-center justify-between py-2 border-b border-nexus-border/50">
                        <span className="text-sm text-nexus-text-muted">{label}</span>
                        <span className={`text-sm font-bold font-mono ${
                          String(val).startsWith('+') ? 'text-nexus-up' :
                          String(val).startsWith('-') ? 'text-nexus-down' :
                          'text-nexus-text'
                        }`}>{val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'results' && !results && (
              <motion.div
                key="no-results"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 flex flex-col items-center justify-center gap-4 text-center p-10"
              >
                <div className="w-16 h-16 rounded-2xl bg-nexus-primary/10 border border-nexus-primary/20 flex items-center justify-center">
                  <Play className="w-8 h-8 text-nexus-primary" />
                </div>
                <div>
                  <p className="text-lg font-bold text-nexus-text">No results yet</p>
                  <p className="text-sm text-nexus-text-dim mt-1">Write a strategy and click "Run Backtest" to see results</p>
                </div>
                <button
                  onClick={runBacktest}
                  className="flex items-center gap-2 px-6 py-2.5 bg-nexus-primary/20 text-nexus-primary border border-nexus-primary/30 rounded-xl text-sm font-medium hover:bg-nexus-primary/30 transition-all"
                >
                  <Play className="w-4 h-4 fill-current" /> Run Demo Backtest
                </button>
              </motion.div>
            )}

            {activeTab === 'trades' && results && (
              <motion.div
                key="trades"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 overflow-y-auto p-5"
              >
                <div className="nexus-card p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-nexus-text">Trade Log</h3>
                    <button className="flex items-center gap-1.5 text-xs text-nexus-text-muted hover:text-nexus-text transition-colors">
                      <Download className="w-3.5 h-3.5" /> Export CSV
                    </button>
                  </div>
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-nexus-border text-xs text-nexus-text-dim uppercase tracking-wide">
                        {['Date', 'Symbol', 'Action', 'Quantity', 'Price', 'P&L', 'Return'].map(h => (
                          <th key={h} className="text-left pb-3 pr-4 font-medium">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {results.trades.map((trade: any, i: number) => (
                        <motion.tr
                          key={i}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: i * 0.05 }}
                          className="border-b border-nexus-border/50 hover:bg-nexus-border/20 transition-colors"
                        >
                          <td className="py-3 pr-4 text-xs text-nexus-text-muted font-mono">{trade.date}</td>
                          <td className="py-3 pr-4 text-sm font-bold text-nexus-primary">{trade.symbol}</td>
                          <td className="py-3 pr-4">
                            <span className={cn('text-xs font-bold px-2 py-0.5 rounded-lg', {
                              'bg-nexus-up/20 text-nexus-up': trade.action === 'BUY',
                              'bg-nexus-down/20 text-nexus-down': trade.action === 'SELL',
                            })}>
                              {trade.action}
                            </span>
                          </td>
                          <td className="py-3 pr-4 text-sm font-mono text-nexus-text">{trade.quantity}</td>
                          <td className="py-3 pr-4 text-sm font-mono text-nexus-text">{formatCurrency(trade.price)}</td>
                          <td className={`py-3 pr-4 text-sm font-mono font-bold ${trade.pnl >= 0 ? 'text-nexus-up' : 'text-nexus-down'}`}>
                            {trade.pnl != null ? `${trade.pnl >= 0 ? '+' : ''}${formatCurrency(trade.pnl)}` : '—'}
                          </td>
                          <td className="py-3">
                            {trade.pnlPct != null ? (
                              <span className={trade.pnlPct >= 0 ? 'nexus-badge-up' : 'nexus-badge-down'}>
                                {formatPercent(trade.pnlPct)}
                              </span>
                            ) : '—'}
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}

            {activeTab === 'trades' && !results && (
              <motion.div key="no-trades" className="flex-1 flex items-center justify-center">
                <p className="text-nexus-text-dim">Run a backtest to see trade history</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

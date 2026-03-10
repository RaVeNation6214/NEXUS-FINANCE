'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LineChart, Line, BarChart, Bar, ComposedChart,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import {
  Bot, Play, Pause, Settings, TrendingUp, TrendingDown,
  Zap, Activity, DollarSign, Target, X, ChevronDown,
} from 'lucide-react';
import { formatCurrency, formatPercent } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

type BotStatus = 'running' | 'paused';
type TradeSide = 'buy' | 'sell';
type RiskLevel = 'low' | 'medium' | 'high';

interface BotConfig {
  capital: number;
  stopLoss: number;
  takeProfit: number;
  positionSize: number;
  startHour: number;
  endHour: number;
  riskLevel: RiskLevel;
}

interface BotData {
  id: number;
  name: string;
  strategy: string;
  status: BotStatus;
  symbol: string;
  pnlToday: number;
  winRate: number;
  tradeCount: number;
  sparkData: { v: number }[];
  config: BotConfig;
}

interface TradeLog {
  id: number;
  time: string;
  botName: string;
  symbol: string;
  side: TradeSide;
  price: number;
  qty: number;
  pnl: number;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

function makeSpark(start: number, len = 20, drift = 0.002): { v: number }[] {
  let v = start;
  return Array.from({ length: len }, () => {
    v *= 1 + (Math.random() - 0.5 + drift) * 0.04;
    return { v: +v.toFixed(4) };
  });
}

const BOTS: BotData[] = [
  {
    id: 1, name: 'Mean Reversion Bot #1', strategy: 'Mean Reversion',
    status: 'running', symbol: 'BTC-USD',
    pnlToday: +1240.50, winRate: 74, tradeCount: 28,
    sparkData: makeSpark(65000, 20, 0.003),
    config: { capital: 50000, stopLoss: 2.0, takeProfit: 4.5, positionSize: 5.0, startHour: 0, endHour: 23, riskLevel: 'medium' },
  },
  {
    id: 2, name: 'Momentum Bot #2', strategy: 'Momentum',
    status: 'running', symbol: 'NVDA',
    pnlToday: +1099.80, winRate: 68, tradeCount: 19,
    sparkData: makeSpark(880, 20, 0.004),
    config: { capital: 30000, stopLoss: 1.5, takeProfit: 3.0, positionSize: 8.0, startHour: 9, endHour: 16, riskLevel: 'high' },
  },
  {
    id: 3, name: 'Grid Trading Bot #3', strategy: 'Grid Trading',
    status: 'paused', symbol: 'ETH-USD',
    pnlToday: -320.40, winRate: 61, tradeCount: 0,
    sparkData: makeSpark(3200, 20, -0.001),
    config: { capital: 20000, stopLoss: 3.0, takeProfit: 2.0, positionSize: 4.0, startHour: 0, endHour: 23, riskLevel: 'low' },
  },
  {
    id: 4, name: 'Arbitrage Bot #4', strategy: 'Arbitrage',
    status: 'paused', symbol: 'BTC-USD / ETH-USD',
    pnlToday: +320.10, winRate: 83, tradeCount: 0,
    sparkData: makeSpark(100, 20, 0.001),
    config: { capital: 40000, stopLoss: 0.5, takeProfit: 1.0, positionSize: 20.0, startHour: 0, endHour: 23, riskLevel: 'low' },
  },
];

const STRATEGY_COLORS: Record<string, string> = {
  'Mean Reversion': 'bg-nexus-primary/20 text-nexus-primary border-nexus-primary/30',
  'Momentum':       'bg-nexus-secondary/20 text-nexus-secondary border-nexus-secondary/30',
  'Grid Trading':   'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  'Arbitrage':      'bg-nexus-up/20 text-nexus-up border-nexus-up/30',
};

function makeTradeLogs(): TradeLog[] {
  const bots = ['Mean Reversion Bot #1', 'Momentum Bot #2', 'Grid Trading Bot #3', 'Arbitrage Bot #4'];
  const symbols = ['BTC-USD', 'NVDA', 'ETH-USD', 'BTC-USD'];
  const sides: TradeSide[] = ['buy', 'sell'];
  const logs: TradeLog[] = [];
  const now = new Date();

  for (let i = 0; i < 20; i++) {
    const botIdx = Math.floor(Math.random() * 4);
    const side = sides[Math.floor(Math.random() * 2)];
    const price = botIdx === 0 ? 65000 + (Math.random() - 0.5) * 2000
                : botIdx === 1 ? 880 + (Math.random() - 0.5) * 40
                : botIdx === 2 ? 3200 + (Math.random() - 0.5) * 100
                : 65000 + (Math.random() - 0.5) * 1000;
    const qty = +(Math.random() * (botIdx === 0 || botIdx === 3 ? 0.08 : 2) + 0.01).toFixed(4);
    const pnl = side === 'buy' ? 0 : (Math.random() - 0.35) * 600;
    const minutesAgo = i * 4 + Math.floor(Math.random() * 3);
    const ts = new Date(now.getTime() - minutesAgo * 60000);
    logs.push({
      id: i,
      time: ts.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      botName: bots[botIdx],
      symbol: symbols[botIdx],
      side,
      price: +price.toFixed(2),
      qty,
      pnl: +pnl.toFixed(2),
    });
  }
  return logs;
}

const TRADE_LOGS = makeTradeLogs();

function makePerfData(): { day: string; dailyPnl: number; cumPnl: number }[] {
  const data = [];
  let cum = 0;
  for (let i = 30; i >= 1; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const daily = (Math.random() - 0.38) * 1200;
    cum += daily;
    data.push({
      day: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      dailyPnl: +daily.toFixed(2),
      cumPnl:   +cum.toFixed(2),
    });
  }
  return data;
}

const PERF_DATA = makePerfData();

// ─── Sub-components ───────────────────────────────────────────────────────────

function BotSparkline({ data, isUp }: { data: { v: number }[]; isUp: boolean }) {
  return (
    <ResponsiveContainer width="100%" height={40}>
      <LineChart data={data} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
        <Line
          type="monotone"
          dataKey="v"
          stroke={isUp ? '#00ff88' : '#ff3366'}
          strokeWidth={1.5}
          dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

interface ConfigModalProps {
  bot: BotData;
  onClose: () => void;
  onSave: (id: number, cfg: BotConfig) => void;
}

function ConfigModal({ bot, onClose, onSave }: ConfigModalProps) {
  const [cfg, setCfg] = useState<BotConfig>({ ...bot.config });

  function update<K extends keyof BotConfig>(key: K, value: BotConfig[K]) {
    setCfg(prev => ({ ...prev, [key]: value }));
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="w-full max-w-lg nexus-card p-6"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-nexus-primary" />
            <h3 className="text-base font-bold text-nexus-text">Configure {bot.name}</h3>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-nexus-border flex items-center justify-center text-nexus-text-dim hover:text-nexus-text transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Fields */}
        <div className="space-y-5">
          {/* Capital Allocation */}
          <div>
            <div className="flex justify-between mb-1.5">
              <label className="text-xs text-nexus-text-dim">Capital Allocation</label>
              <span className="text-xs font-bold text-nexus-primary font-mono">{formatCurrency(cfg.capital)}</span>
            </div>
            <input
              type="range" min={1000} max={200000} step={1000}
              value={cfg.capital}
              onChange={e => update('capital', +e.target.value)}
              className="w-full accent-[#00d4ff] h-1.5 rounded-full bg-nexus-border cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-nexus-text-dim mt-1">
              <span>$1k</span><span>$200k</span>
            </div>
          </div>

          {/* Stop Loss */}
          <div>
            <div className="flex justify-between mb-1.5">
              <label className="text-xs text-nexus-text-dim">Stop Loss</label>
              <span className="text-xs font-bold text-nexus-down font-mono">{cfg.stopLoss.toFixed(1)}%</span>
            </div>
            <input
              type="range" min={0.5} max={10} step={0.5}
              value={cfg.stopLoss}
              onChange={e => update('stopLoss', +e.target.value)}
              className="w-full accent-[#ff3366] h-1.5 rounded-full bg-nexus-border cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-nexus-text-dim mt-1">
              <span>0.5%</span><span>10%</span>
            </div>
          </div>

          {/* Take Profit */}
          <div>
            <div className="flex justify-between mb-1.5">
              <label className="text-xs text-nexus-text-dim">Take Profit</label>
              <span className="text-xs font-bold text-nexus-up font-mono">{cfg.takeProfit.toFixed(1)}%</span>
            </div>
            <input
              type="range" min={0.5} max={20} step={0.5}
              value={cfg.takeProfit}
              onChange={e => update('takeProfit', +e.target.value)}
              className="w-full accent-[#00ff88] h-1.5 rounded-full bg-nexus-border cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-nexus-text-dim mt-1">
              <span>0.5%</span><span>20%</span>
            </div>
          </div>

          {/* Position Size */}
          <div>
            <div className="flex justify-between mb-1.5">
              <label className="text-xs text-nexus-text-dim">Position Size (% of capital)</label>
              <span className="text-xs font-bold text-nexus-text font-mono">{cfg.positionSize.toFixed(1)}%</span>
            </div>
            <input
              type="range" min={1} max={50} step={1}
              value={cfg.positionSize}
              onChange={e => update('positionSize', +e.target.value)}
              className="w-full accent-[#7c3aed] h-1.5 rounded-full bg-nexus-border cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-nexus-text-dim mt-1">
              <span>1%</span><span>50%</span>
            </div>
          </div>

          {/* Trading Hours */}
          <div>
            <label className="text-xs text-nexus-text-dim block mb-1.5">Trading Hours (UTC)</label>
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <p className="text-[10px] text-nexus-text-dim mb-1">Start</p>
                <input
                  type="number" min={0} max={23}
                  value={cfg.startHour}
                  onChange={e => update('startHour', +e.target.value)}
                  className="w-full bg-nexus-surface border border-nexus-border rounded-lg px-3 py-2 text-sm text-nexus-text focus:outline-none focus:border-nexus-primary"
                />
              </div>
              <span className="text-nexus-text-dim mt-4">–</span>
              <div className="flex-1">
                <p className="text-[10px] text-nexus-text-dim mb-1">End</p>
                <input
                  type="number" min={0} max={23}
                  value={cfg.endHour}
                  onChange={e => update('endHour', +e.target.value)}
                  className="w-full bg-nexus-surface border border-nexus-border rounded-lg px-3 py-2 text-sm text-nexus-text focus:outline-none focus:border-nexus-primary"
                />
              </div>
            </div>
          </div>

          {/* Risk Level */}
          <div>
            <label className="text-xs text-nexus-text-dim block mb-2">Risk Level</label>
            <div className="flex gap-2">
              {(['low', 'medium', 'high'] as RiskLevel[]).map(level => (
                <button
                  key={level}
                  onClick={() => update('riskLevel', level)}
                  className={`flex-1 py-2 rounded-xl text-xs font-semibold capitalize border transition-all ${
                    cfg.riskLevel === level
                      ? level === 'low'    ? 'bg-nexus-up/20 text-nexus-up border-nexus-up/30'
                      : level === 'medium' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
                      :                     'bg-nexus-down/20 text-nexus-down border-nexus-down/30'
                      : 'bg-nexus-border text-nexus-text-dim border-nexus-border hover:border-nexus-border-light'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-sm text-nexus-text-dim border border-nexus-border hover:border-nexus-border-light transition-all"
          >
            Cancel
          </button>
          <button
            onClick={() => { onSave(bot.id, cfg); onClose(); }}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-nexus-primary/20 text-nexus-primary border border-nexus-primary/30 hover:bg-nexus-primary/30 transition-all"
          >
            Save Configuration
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function BotsPage() {
  const [bots, setBots] = useState<BotData[]>(BOTS);
  const [configuringBot, setConfiguringBot] = useState<BotData | null>(null);

  function toggleBotStatus(id: number) {
    setBots(prev =>
      prev.map(b => b.id === id
        ? { ...b, status: b.status === 'running' ? 'paused' : 'running' }
        : b
      )
    );
  }

  function saveConfig(id: number, cfg: BotConfig) {
    setBots(prev => prev.map(b => b.id === id ? { ...b, config: cfg } : b));
  }

  const runningBots    = bots.filter(b => b.status === 'running').length;
  const totalPnlToday  = bots.reduce((s, b) => s + b.pnlToday, 0);
  const tradesToday    = bots.reduce((s, b) => s + b.tradeCount, 0);

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3"
      >
        <div className="w-10 h-10 rounded-xl bg-nexus-up/10 border border-nexus-up/20 flex items-center justify-center">
          <Bot className="w-5 h-5 text-nexus-up" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-nexus-text">Automated Trading Bots</h1>
          <p className="text-xs text-nexus-text-dim mt-0.5">Monitor, configure and manage your algorithmic strategies</p>
        </div>
      </motion.div>

      {/* ── Section 1: Overview Cards ── */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Bots',    value: String(bots.length), icon: Bot,          color: 'text-nexus-text',      bg: 'bg-nexus-border/50' },
          { label: 'Running',       value: String(runningBots), icon: Activity,     color: 'text-nexus-up',        bg: 'bg-nexus-up/10'     },
          { label: "Total P&L Today", value: `${totalPnlToday >= 0 ? '+' : ''}${formatCurrency(totalPnlToday)}`,
            icon: DollarSign, color: totalPnlToday >= 0 ? 'text-nexus-up' : 'text-nexus-down', bg: totalPnlToday >= 0 ? 'bg-nexus-up/10' : 'bg-nexus-down/10' },
          { label: 'Trades Today',  value: String(tradesToday), icon: Zap,          color: 'text-nexus-primary',   bg: 'bg-nexus-primary/10' },
        ].map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="nexus-card px-5 py-4 hover:border-nexus-border-light transition-all"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-nexus-text-dim">{card.label}</span>
              <div className={`w-8 h-8 rounded-lg ${card.bg} flex items-center justify-center`}>
                <card.icon className={`w-4 h-4 ${card.color}`} />
              </div>
            </div>
            <p className={`text-2xl font-bold font-mono ${card.color}`}>{card.value}</p>
          </motion.div>
        ))}
      </div>

      {/* ── Section 2: Bot Cards Grid ── */}
      <section>
        <h2 className="text-sm font-semibold text-nexus-text-muted uppercase tracking-widest mb-3">Bot Portfolio</h2>
        <div className="grid grid-cols-4 gap-4">
          {bots.map((bot, i) => {
            const isUp = bot.pnlToday >= 0;
            const sparkIsUp = bot.sparkData[bot.sparkData.length - 1].v >= bot.sparkData[0].v;
            return (
              <motion.div
                key={bot.id}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.08 }}
                className={`nexus-card p-5 flex flex-col gap-3 transition-all hover:border-nexus-border-light ${
                  bot.status === 'paused' ? 'opacity-75' : ''
                }`}
              >
                {/* Bot header */}
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-nexus-text truncate">{bot.name}</h3>
                    <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border mt-1 ${STRATEGY_COLORS[bot.strategy]}`}>
                      {bot.strategy}
                    </span>
                  </div>
                  {/* Status dot */}
                  <div className={`w-2.5 h-2.5 rounded-full mt-1 flex-shrink-0 ${
                    bot.status === 'running' ? 'bg-nexus-up animate-pulse' : 'bg-nexus-text-dim'
                  }`} />
                </div>

                {/* Symbol */}
                <div className="flex items-center justify-between">
                  <span className="text-xs text-nexus-text-dim">Symbol</span>
                  <span className="text-xs font-bold font-mono text-nexus-text">{bot.symbol}</span>
                </div>

                {/* Today's P&L */}
                <div className="flex items-center justify-between">
                  <span className="text-xs text-nexus-text-dim">Today's P&L</span>
                  <span className={`text-sm font-bold font-mono ${isUp ? 'text-nexus-up' : 'text-nexus-down'}`}>
                    {isUp ? '+' : ''}{formatCurrency(bot.pnlToday)}
                  </span>
                </div>

                {/* Win Rate */}
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-xs text-nexus-text-dim">Win Rate</span>
                    <span className="text-xs font-bold text-nexus-text">{bot.winRate}%</span>
                  </div>
                  <div className="h-1.5 bg-nexus-border rounded-full overflow-hidden">
                    <div
                      className="h-full bg-nexus-primary rounded-full transition-all duration-500"
                      style={{ width: `${bot.winRate}%` }}
                    />
                  </div>
                </div>

                {/* Trade count */}
                <div className="flex items-center justify-between">
                  <span className="text-xs text-nexus-text-dim">Trades Today</span>
                  <span className="text-xs font-mono text-nexus-text-muted">{bot.tradeCount}</span>
                </div>

                {/* Sparkline */}
                <div className="h-10">
                  <BotSparkline data={bot.sparkData} isUp={sparkIsUp} />
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => setConfiguringBot(bot)}
                    className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-medium text-nexus-text-muted border border-nexus-border hover:border-nexus-border-light hover:text-nexus-text transition-all"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    Config
                  </button>
                  <button
                    onClick={() => toggleBotStatus(bot.id)}
                    className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-semibold border transition-all ${
                      bot.status === 'running'
                        ? 'bg-nexus-down/10 text-nexus-down border-nexus-down/20 hover:bg-nexus-down/20'
                        : 'bg-nexus-up/10 text-nexus-up border-nexus-up/20 hover:bg-nexus-up/20'
                    }`}
                  >
                    {bot.status === 'running'
                      ? <><Pause className="w-3.5 h-3.5" /> Stop</>
                      : <><Play  className="w-3.5 h-3.5" /> Start</>
                    }
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ── Section 3 + 5: Trade Log & Performance Chart ── */}
      <div className="grid grid-cols-3 gap-6">
        {/* Trade Log */}
        <div className="col-span-2 nexus-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-4 h-4 text-nexus-primary" />
            <h2 className="text-base font-bold text-nexus-text">Live Trade Log</h2>
            <span className="ml-auto flex items-center gap-1.5 text-xs text-nexus-up">
              <span className="w-1.5 h-1.5 bg-nexus-up rounded-full animate-pulse" />
              Live
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-nexus-border">
                  {['Time', 'Bot', 'Symbol', 'Side', 'Price', 'Qty', 'P&L'].map(h => (
                    <th key={h} className="text-left text-xs font-medium text-nexus-text-dim uppercase tracking-wide pb-3 pr-4">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TRADE_LOGS.map((trade, i) => (
                  <motion.tr
                    key={trade.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02 }}
                    className="border-b border-nexus-border/40 hover:bg-nexus-border/20 transition-colors"
                  >
                    <td className="py-2 pr-4 text-xs font-mono text-nexus-text-dim whitespace-nowrap">{trade.time}</td>
                    <td className="py-2 pr-4 text-xs text-nexus-text-muted max-w-[120px] truncate">{trade.botName}</td>
                    <td className="py-2 pr-4 text-xs font-bold text-nexus-text font-mono">{trade.symbol}</td>
                    <td className="py-2 pr-4">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        trade.side === 'buy'
                          ? 'bg-nexus-up/10 text-nexus-up'
                          : 'bg-nexus-down/10 text-nexus-down'
                      }`}>
                        {trade.side.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-2 pr-4 text-xs font-mono text-nexus-text">{formatCurrency(trade.price)}</td>
                    <td className="py-2 pr-4 text-xs font-mono text-nexus-text-muted">{trade.qty}</td>
                    <td className="py-2">
                      {trade.side === 'buy' ? (
                        <span className="text-xs text-nexus-text-dim">—</span>
                      ) : (
                        <span className={`text-xs font-bold font-mono ${trade.pnl >= 0 ? 'text-nexus-up' : 'text-nexus-down'}`}>
                          {trade.pnl >= 0 ? '+' : ''}{formatCurrency(trade.pnl)}
                        </span>
                      )}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Performance Chart */}
        <div className="nexus-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-nexus-up" />
            <h2 className="text-base font-bold text-nexus-text">30-Day Performance</h2>
          </div>
          <div className="flex items-center gap-4 mb-4 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm bg-nexus-primary/60" />
              <span className="text-nexus-text-dim">Daily P&L</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-0.5 bg-nexus-up rounded" />
              <span className="text-nexus-text-dim">Cumulative</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={PERF_DATA} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" />
              <XAxis
                dataKey="day"
                tick={{ fill: '#64748b', fontSize: 9 }}
                interval={4}
                tickLine={false}
              />
              <YAxis
                yAxisId="left"
                tick={{ fill: '#64748b', fontSize: 10 }}
                tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fill: '#64748b', fontSize: 10 }}
                tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip
                contentStyle={{ background: '#0f1923', border: '1px solid #1e2d45', borderRadius: 8, fontSize: 11 }}
                formatter={(value: number, name: string) => [formatCurrency(value), name === 'dailyPnl' ? 'Daily P&L' : 'Cumulative']}
              />
              <Bar
                yAxisId="left"
                dataKey="dailyPnl"
                fill="#00d4ff"
                fillOpacity={0.5}
                radius={[2, 2, 0, 0]}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="cumPnl"
                stroke="#00ff88"
                strokeWidth={2}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Config Modal */}
      <AnimatePresence>
        {configuringBot && (
          <ConfigModal
            bot={configuringBot}
            onClose={() => setConfiguringBot(null)}
            onSave={saveConfig}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

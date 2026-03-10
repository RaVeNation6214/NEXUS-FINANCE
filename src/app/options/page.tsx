'use client';

import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calculator, TrendingUp, TrendingDown, Target, Zap, BookOpen,
  Activity, ChevronDown, Brain, AlertCircle, CheckCircle2,
  BarChart3, DollarSign, Percent, Clock,
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from 'recharts';
import { formatCurrency, cn } from '@/lib/utils';

// ── Black-Scholes Implementation ──────────────────────────────────────────────

function normalCDF(x: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  const sign = x < 0 ? -1 : 1;
  const absX = Math.abs(x);
  const t = 1 / (1 + p * absX);
  const y =
    1 -
    ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-absX * absX);
  return 0.5 * (1 + sign * y);
}

function normalPDF(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

interface BSResult {
  price: number;
  delta: number;
  gamma: number;
  theta: number;
  vega: number;
  d1: number;
  d2: number;
}

function blackScholes(
  S: number,
  K: number,
  T: number,
  r: number,
  sigma: number,
  type: 'call' | 'put'
): BSResult {
  if (T <= 0) {
    const intrinsic = type === 'call' ? Math.max(S - K, 0) : Math.max(K - S, 0);
    return { price: intrinsic, delta: type === 'call' ? (S > K ? 1 : 0) : (S < K ? -1 : 0), gamma: 0, theta: 0, vega: 0, d1: 0, d2: 0 };
  }
  const sqrtT = Math.sqrt(T);
  const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * sqrtT);
  const d2 = d1 - sigma * sqrtT;
  const Nd1 = normalCDF(d1);
  const Nd2 = normalCDF(d2);
  const Nnd1 = normalCDF(-d1);
  const Nnd2 = normalCDF(-d2);
  const nd1 = normalPDF(d1);
  const discountFactor = Math.exp(-r * T);

  let price: number, delta: number, theta: number;

  if (type === 'call') {
    price = S * Nd1 - K * discountFactor * Nd2;
    delta = Nd1;
    theta = (-(S * nd1 * sigma) / (2 * sqrtT) - r * K * discountFactor * Nd2) / 365;
  } else {
    price = K * discountFactor * Nnd2 - S * Nnd1;
    delta = Nd1 - 1;
    theta = (-(S * nd1 * sigma) / (2 * sqrtT) + r * K * discountFactor * Nnd2) / 365;
  }

  const gamma = nd1 / (S * sigma * sqrtT);
  const vega = S * nd1 * sqrtT / 100;

  return { price, delta, gamma, theta, vega, d1, d2 };
}

// ── Mock Options Chain Data ───────────────────────────────────────────────────

function generateChain(spot: number, symbol: string) {
  const strikes = Array.from({ length: 10 }, (_, i) => Math.round((spot * (0.90 + i * 0.022)) / 5) * 5);
  return strikes.map((strike) => {
    const moneyness = spot / strike;
    const callIV = 0.22 + (1 - moneyness) * 0.3 + Math.random() * 0.05;
    const putIV = callIV + 0.02;
    const T = 30 / 365;
    const callBS = blackScholes(spot, strike, T, 0.05, callIV, 'call');
    const putBS = blackScholes(spot, strike, T, 0.05, putIV, 'put');
    return {
      strike,
      callPrice: callBS.price,
      putPrice: putBS.price,
      callIV: (callIV * 100).toFixed(1),
      putIV: (putIV * 100).toFixed(1),
      callOI: Math.floor(Math.random() * 50000 + 1000),
      putOI: Math.floor(Math.random() * 50000 + 1000),
      callVol: Math.floor(Math.random() * 20000 + 500),
      putVol: Math.floor(Math.random() * 20000 + 500),
      inTheMoney: spot > strike,
    };
  });
}

// ── Strategy Definitions ──────────────────────────────────────────────────────

type StrategyKey = 'covered_call' | 'protective_put' | 'bull_call_spread' | 'iron_condor' | 'straddle';

interface StrategyInfo {
  name: string;
  description: string;
  icon: string;
  color: string;
  maxProfit: (S: number, K: number, premium: number) => string;
  maxLoss: (S: number, K: number, premium: number) => string;
  breakeven: (S: number, K: number, premium: number) => string;
}

const STRATEGIES: Record<StrategyKey, StrategyInfo> = {
  covered_call: {
    name: 'Covered Call',
    description: 'Own 100 shares, sell a call. Collect premium, cap upside. Best in neutral-to-slightly-bullish markets.',
    icon: '📈',
    color: 'text-nexus-up',
    maxProfit: (S, K, premium) => `${formatCurrency(K - S + premium * 100)} (if called away)`,
    maxLoss: (S, K, premium) => `${formatCurrency(-(S - premium * 100))} (stock goes to zero)`,
    breakeven: (S, K, premium) => `$${(S - premium).toFixed(2)}`,
  },
  protective_put: {
    name: 'Protective Put',
    description: 'Own 100 shares, buy a put. Insurance against downside. Unlimited upside retained.',
    icon: '🛡️',
    color: 'text-nexus-primary',
    maxProfit: (S, K, premium) => 'Unlimited (stock rises)',
    maxLoss: (S, K, premium) => `${formatCurrency(-(S - K + premium * 100))} (stock falls to strike)`,
    breakeven: (S, K, premium) => `$${(S + premium).toFixed(2)}`,
  },
  bull_call_spread: {
    name: 'Bull Call Spread',
    description: 'Buy lower-strike call, sell higher-strike call. Reduced cost, capped profit. Best in moderately bullish markets.',
    icon: '🐂',
    color: 'text-nexus-up',
    maxProfit: (S, K, premium) => `${formatCurrency((K * 1.05 - K) * 100 - premium * 100)}`,
    maxLoss: (S, K, premium) => `${formatCurrency(-(premium * 100))} (net debit paid)`,
    breakeven: (S, K, premium) => `$${(K + premium).toFixed(2)}`,
  },
  iron_condor: {
    name: 'Iron Condor',
    description: 'Sell OTM call + OTM put, buy further OTM call + put. Profit from low volatility and time decay.',
    icon: '🦅',
    color: 'text-nexus-secondary',
    maxProfit: (S, K, premium) => `${formatCurrency(premium * 100)} (net credit received)`,
    maxLoss: (S, K, premium) => `${formatCurrency(-(K * 0.05 * 100 - premium * 100))} (wings width minus credit)`,
    breakeven: (S, K, premium) => `$${(K - premium).toFixed(2)} / $${(K * 1.04 + premium).toFixed(2)}`,
  },
  straddle: {
    name: 'Straddle',
    description: 'Buy both a call and put at the same strike. Profit from large moves in either direction. Ideal for earnings.',
    icon: '⚡',
    color: 'text-nexus-primary',
    maxProfit: (S, K, premium) => 'Unlimited (large price move)',
    maxLoss: (S, K, premium) => `${formatCurrency(-(premium * 100))} (both options expire worthless)`,
    breakeven: (S, K, premium) => `$${(K - premium).toFixed(2)} / $${(K + premium).toFixed(2)}`,
  },
};

// ── Subcomponents ─────────────────────────────────────────────────────────────

function GreekCard({ label, value, color, description }: { label: string; value: string; color: string; description: string }) {
  return (
    <div className="nexus-card p-4 flex flex-col gap-1">
      <p className="text-xs text-nexus-text-dim uppercase tracking-wide">{label}</p>
      <p className={`text-xl font-bold font-mono ${color}`}>{value}</p>
      <p className="text-[10px] text-nexus-text-dim leading-snug">{description}</p>
    </div>
  );
}

function SectionHeader({ icon: Icon, title, subtitle }: { icon: any; title: string; subtitle?: string }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      <div className="w-8 h-8 rounded-xl bg-nexus-primary/10 border border-nexus-primary/20 flex items-center justify-center">
        <Icon className="w-4 h-4 text-nexus-primary" />
      </div>
      <div>
        <h2 className="text-base font-bold text-nexus-text">{title}</h2>
        {subtitle && <p className="text-xs text-nexus-text-muted">{subtitle}</p>}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function OptionsPage() {
  // Calculator state
  const [symbol, setSymbol] = useState('AAPL');
  const [spotPrice, setSpotPrice] = useState(185);
  const [strikePrice, setStrikePrice] = useState(190);
  const [expiryDate, setExpiryDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });
  const [volatility, setVolatility] = useState(28);
  const [riskFreeRate, setRiskFreeRate] = useState(5.25);
  const [optionType, setOptionType] = useState<'call' | 'put'>('call');

  // Strategy builder state
  const [selectedStrategy, setSelectedStrategy] = useState<StrategyKey>('covered_call');
  const [strategyOpen, setStrategyOpen] = useState(false);

  // Earnings analyzer state
  const [earningsTicker, setEarningsTicker] = useState('AAPL');
  const [earningsDate, setEarningsDate] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<any>(null);

  // Compute BS values
  const T = useMemo(() => {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const days = (expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);
    return Math.max(days / 365, 0);
  }, [expiryDate]);

  const callResult = useMemo(() => blackScholes(spotPrice, strikePrice, T, riskFreeRate / 100, volatility / 100, 'call'), [spotPrice, strikePrice, T, riskFreeRate, volatility]);
  const putResult = useMemo(() => blackScholes(spotPrice, strikePrice, T, riskFreeRate / 100, volatility / 100, 'put'), [spotPrice, strikePrice, T, riskFreeRate, volatility]);
  const activeResult = optionType === 'call' ? callResult : putResult;

  // Options chain mock data
  const chainData = useMemo(() => generateChain(spotPrice, symbol), [spotPrice, symbol]);

  // P&L diagram data
  const pnlData = useMemo(() => {
    const prices = Array.from({ length: 61 }, (_, i) => spotPrice * (0.7 + i * 0.01));
    return prices.map((price) => {
      const type = optionType;
      const pnl = type === 'call'
        ? Math.max(price - strikePrice, 0) - activeResult.price
        : Math.max(strikePrice - price, 0) - activeResult.price;
      return { price: price.toFixed(0), pnl: parseFloat((pnl * 100).toFixed(2)) };
    });
  }, [spotPrice, strikePrice, activeResult.price, optionType]);

  const strategy = STRATEGIES[selectedStrategy];

  const analyzeEarnings = useCallback(async () => {
    if (!earningsTicker) return;
    setAiLoading(true);
    setAiResult(null);
    try {
      const prompt = `Analyze options strategy for ${earningsTicker} earnings on ${earningsDate || 'upcoming date'}.
      Provide: expected move range, historical earnings beats/misses (last 8 quarters), key metrics to watch,
      and the best options strategy for this earnings event. Format as JSON with fields:
      expectedMove, historicalBeats, historicalMisses, keyMetrics, recommendedStrategy, reasoning.`;

      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: prompt, context: 'options_earnings' }),
      });

      if (res.ok) {
        const data = await res.json();
        setAiResult({ source: 'ai', content: data.message || data.content || data });
      } else {
        throw new Error('API error');
      }
    } catch {
      // Mock fallback
      setAiResult({
        source: 'mock',
        ticker: earningsTicker,
        expectedMove: '±8.2%',
        impliedMove: `$${(spotPrice * 0.082).toFixed(2)}`,
        historicalData: [
          { quarter: 'Q3 2024', result: 'Beat', epsEstimate: '1.45', epsActual: '1.64', move: '+4.8%' },
          { quarter: 'Q2 2024', result: 'Beat', epsEstimate: '1.35', epsActual: '1.40', move: '+2.1%' },
          { quarter: 'Q1 2024', result: 'Miss', epsEstimate: '1.52', epsActual: '1.46', move: '-3.7%' },
          { quarter: 'Q4 2023', result: 'Beat', epsEstimate: '2.10', epsActual: '2.18', move: '+1.9%' },
          { quarter: 'Q3 2023', result: 'Beat', epsEstimate: '1.39', epsActual: '1.46', move: '+3.4%' },
          { quarter: 'Q2 2023', result: 'Miss', epsEstimate: '1.19', epsActual: '1.17', move: '-0.8%' },
          { quarter: 'Q1 2023', result: 'Beat', epsEstimate: '1.43', epsActual: '1.52', move: '+5.1%' },
          { quarter: 'Q4 2022', result: 'Miss', epsEstimate: '1.94', epsActual: '1.88', move: '-4.2%' },
        ],
        keyMetrics: ['iPhone revenue guidance', 'Services segment growth', 'China market performance', 'Gross margin expansion', 'Capital return program'],
        recommendation: 'Short Strangle or Iron Condor — IV crush post-earnings likely. Sell $185/$195 strangle for ~$4.20 credit.',
        riskNote: 'If expecting a large move, consider buying a straddle. Historical avg move is 4.1%, current implied move is 8.2% — options appear overpriced.',
      });
    } finally {
      setAiLoading(false);
    }
  }, [earningsTicker, earningsDate, spotPrice]);

  const inputClass = 'w-full h-9 px-3 text-sm bg-nexus-bg border border-nexus-border rounded-xl text-nexus-text placeholder:text-nexus-text-dim focus:outline-none focus:border-nexus-primary/50 font-mono';
  const labelClass = 'text-xs text-nexus-text-muted mb-1.5 block';

  return (
    <div className="p-6 space-y-6 overflow-y-auto h-full">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-nexus-text">Options Strategy Generator</h1>
          <p className="text-sm text-nexus-text-muted mt-1">Black-Scholes pricing, Greeks, strategy builder & earnings analysis</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-nexus-primary/10 border border-nexus-primary/20 rounded-xl">
          <div className="w-1.5 h-1.5 rounded-full bg-nexus-primary animate-pulse" />
          <span className="text-xs text-nexus-primary font-medium">Live Pricing Engine</span>
        </div>
      </div>

      {/* ── Section 1: Black-Scholes Calculator ── */}
      <div className="nexus-card p-6">
        <SectionHeader icon={Calculator} title="Options Chain Calculator" subtitle="Real-time Black-Scholes pricing with Greeks" />

        <div className="grid grid-cols-6 gap-4 mb-6">
          <div>
            <label className={labelClass}>Underlying Symbol</label>
            <input
              type="text"
              value={symbol}
              onChange={e => setSymbol(e.target.value.toUpperCase())}
              className={inputClass}
              placeholder="AAPL"
            />
          </div>
          <div>
            <label className={labelClass}>Current Price ($)</label>
            <input
              type="number"
              value={spotPrice}
              onChange={e => setSpotPrice(parseFloat(e.target.value) || 0)}
              className={inputClass}
              step="0.01"
            />
          </div>
          <div>
            <label className={labelClass}>Strike Price ($)</label>
            <input
              type="number"
              value={strikePrice}
              onChange={e => setStrikePrice(parseFloat(e.target.value) || 0)}
              className={inputClass}
              step="0.5"
            />
          </div>
          <div>
            <label className={labelClass}>Expiry Date</label>
            <input
              type="date"
              value={expiryDate}
              onChange={e => setExpiryDate(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Implied Volatility (%)</label>
            <input
              type="number"
              value={volatility}
              onChange={e => setVolatility(parseFloat(e.target.value) || 0)}
              className={inputClass}
              step="0.5"
              min="1"
              max="200"
            />
          </div>
          <div>
            <label className={labelClass}>Risk-Free Rate (%)</label>
            <input
              type="number"
              value={riskFreeRate}
              onChange={e => setRiskFreeRate(parseFloat(e.target.value) || 0)}
              className={inputClass}
              step="0.25"
            />
          </div>
        </div>

        {/* Call / Put Toggle */}
        <div className="flex gap-2 mb-6">
          {(['call', 'put'] as const).map(type => (
            <button
              key={type}
              onClick={() => setOptionType(type)}
              className={cn(
                'flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold border transition-all',
                optionType === type
                  ? type === 'call'
                    ? 'bg-nexus-up/20 text-nexus-up border-nexus-up/40'
                    : 'bg-nexus-down/20 text-nexus-down border-nexus-down/40'
                  : 'bg-nexus-card border-nexus-border text-nexus-text-muted hover:border-nexus-border-light'
              )}
            >
              {type === 'call' ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
              {type.charAt(0).toUpperCase() + type.slice(1)} Option
            </button>
          ))}
          <div className="ml-auto flex items-center gap-6 text-sm">
            <div>
              <span className="text-nexus-text-muted">Time to Expiry:</span>
              <span className="ml-2 font-mono font-bold text-nexus-text">{(T * 365).toFixed(0)} days</span>
            </div>
            <div>
              <span className="text-nexus-text-muted">Moneyness:</span>
              <span className={cn('ml-2 font-mono font-bold', spotPrice >= strikePrice ? 'text-nexus-up' : 'text-nexus-down')}>
                {spotPrice >= strikePrice ? 'ITM' : 'OTM'} ({((spotPrice / strikePrice - 1) * 100).toFixed(1)}%)
              </span>
            </div>
          </div>
        </div>

        {/* Results Grid */}
        <div className="grid grid-cols-3 gap-4 mb-4">
          {/* Call Price */}
          <div className="col-span-1 nexus-card bg-nexus-up/5 border-nexus-up/20 p-4">
            <p className="text-xs text-nexus-text-dim uppercase tracking-wide mb-1">Call Price</p>
            <p className="text-2xl font-bold font-mono text-nexus-up">${callResult.price.toFixed(4)}</p>
            <p className="text-xs text-nexus-text-dim mt-1">Per share · ×100 = ${(callResult.price * 100).toFixed(2)}</p>
          </div>
          {/* Put Price */}
          <div className="col-span-1 nexus-card bg-nexus-down/5 border-nexus-down/20 p-4">
            <p className="text-xs text-nexus-text-dim uppercase tracking-wide mb-1">Put Price</p>
            <p className="text-2xl font-bold font-mono text-nexus-down">${putResult.price.toFixed(4)}</p>
            <p className="text-xs text-nexus-text-dim mt-1">Per share · ×100 = ${(putResult.price * 100).toFixed(2)}</p>
          </div>
          {/* Put-Call Parity */}
          <div className="col-span-1 nexus-card p-4">
            <p className="text-xs text-nexus-text-dim uppercase tracking-wide mb-1">Put-Call Parity Check</p>
            <p className="text-sm font-mono text-nexus-primary">
              C - P = {(callResult.price - putResult.price).toFixed(4)}
            </p>
            <p className="text-xs text-nexus-text-dim mt-1">
              S - Ke⁻ʳᵀ = {(spotPrice - strikePrice * Math.exp(-(riskFreeRate / 100) * T)).toFixed(4)}
            </p>
          </div>
        </div>

        {/* Greeks */}
        <div className="grid grid-cols-4 gap-3">
          <GreekCard
            label="Delta (Δ)"
            value={activeResult.delta.toFixed(4)}
            color={activeResult.delta >= 0 ? 'text-nexus-up' : 'text-nexus-down'}
            description="$ change per $1 move in underlying"
          />
          <GreekCard
            label="Gamma (Γ)"
            value={activeResult.gamma.toFixed(6)}
            color="text-nexus-primary"
            description="Delta change per $1 move in underlying"
          />
          <GreekCard
            label="Theta (Θ)"
            value={activeResult.theta.toFixed(4)}
            color="text-nexus-down"
            description="Daily time decay (per day)"
          />
          <GreekCard
            label="Vega (ν)"
            value={activeResult.vega.toFixed(4)}
            color="text-nexus-secondary"
            description="$ change per 1% change in IV"
          />
        </div>
      </div>

      {/* ── Section 2: Strategy Builder ── */}
      <div className="nexus-card p-6">
        <SectionHeader icon={Target} title="Strategy Builder" subtitle="Select a multi-leg strategy and see computed parameters" />

        <div className="flex gap-4 mb-6">
          <div className="relative flex-1">
            <button
              onClick={() => setStrategyOpen(!strategyOpen)}
              className="w-full flex items-center justify-between h-10 px-4 bg-nexus-bg border border-nexus-border rounded-xl text-sm text-nexus-text hover:border-nexus-primary/40 transition-all"
            >
              <span className="font-medium">{strategy.name}</span>
              <ChevronDown className={cn('w-4 h-4 text-nexus-text-muted transition-transform', strategyOpen && 'rotate-180')} />
            </button>
            <AnimatePresence>
              {strategyOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="absolute z-20 top-12 left-0 right-0 bg-nexus-surface border border-nexus-border rounded-xl shadow-xl overflow-hidden"
                >
                  {(Object.entries(STRATEGIES) as [StrategyKey, StrategyInfo][]).map(([key, s]) => (
                    <button
                      key={key}
                      onClick={() => { setSelectedStrategy(key); setStrategyOpen(false); }}
                      className={cn(
                        'w-full text-left px-4 py-3 text-sm flex items-center gap-3 transition-colors hover:bg-nexus-border/30',
                        selectedStrategy === key ? 'bg-nexus-primary/10 text-nexus-primary' : 'text-nexus-text'
                      )}
                    >
                      <span>{s.icon}</span>
                      <div>
                        <p className="font-medium">{s.name}</p>
                        <p className="text-[11px] text-nexus-text-dim truncate max-w-xs">{s.description}</p>
                      </div>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="nexus-card bg-nexus-bg p-4">
            <p className="text-xs text-nexus-text-dim uppercase tracking-wide mb-2">Strategy</p>
            <p className="text-sm font-bold text-nexus-text">{strategy.name}</p>
            <p className="text-xs text-nexus-text-muted mt-2 leading-relaxed">{strategy.description}</p>
          </div>
          <div className="nexus-card bg-nexus-bg p-4 space-y-3">
            <div>
              <p className="text-xs text-nexus-text-dim uppercase tracking-wide mb-1">Max Profit</p>
              <p className="text-sm font-bold font-mono text-nexus-up">
                {strategy.maxProfit(spotPrice, strikePrice, activeResult.price)}
              </p>
            </div>
            <div>
              <p className="text-xs text-nexus-text-dim uppercase tracking-wide mb-1">Max Loss</p>
              <p className="text-sm font-bold font-mono text-nexus-down">
                {strategy.maxLoss(spotPrice, strikePrice, activeResult.price)}
              </p>
            </div>
          </div>
          <div className="nexus-card bg-nexus-bg p-4">
            <p className="text-xs text-nexus-text-dim uppercase tracking-wide mb-2">Breakeven</p>
            <p className="text-sm font-bold font-mono text-nexus-primary">
              {strategy.breakeven(spotPrice, strikePrice, activeResult.price)}
            </p>
            <div className="mt-3 pt-3 border-t border-nexus-border">
              <p className="text-xs text-nexus-text-dim uppercase tracking-wide mb-1">Option Premium</p>
              <p className="text-sm font-mono text-nexus-text">${activeResult.price.toFixed(2)} × 100 = ${(activeResult.price * 100).toFixed(2)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Section 3: Options Chain Table ── */}
      <div className="nexus-card p-6">
        <SectionHeader icon={BarChart3} title="Options Chain" subtitle={`${symbol} — 30-day expiry options (mock data)`} />

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-nexus-border text-[11px] text-nexus-text-dim uppercase tracking-wide">
                <th className="text-center pb-3 px-2 text-nexus-up" colSpan={4}>CALLS</th>
                <th className="text-center pb-3 px-2 text-nexus-text-muted">STRIKE</th>
                <th className="text-center pb-3 px-2 text-nexus-down" colSpan={4}>PUTS</th>
              </tr>
              <tr className="border-b border-nexus-border text-[11px] text-nexus-text-dim uppercase tracking-wide">
                {['Price', 'IV', 'OI', 'Vol'].map(h => <th key={`c-${h}`} className="text-right pb-2 px-2 font-medium">{h}</th>)}
                <th className="text-center pb-2 px-3 font-medium text-nexus-text-muted">$</th>
                {['Price', 'IV', 'OI', 'Vol'].map(h => <th key={`p-${h}`} className="text-right pb-2 px-2 font-medium">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {chainData.map((row, i) => (
                <motion.tr
                  key={row.strike}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.04 }}
                  className={cn(
                    'border-b border-nexus-border/40 hover:bg-nexus-border/20 transition-colors text-sm',
                    row.strike === strikePrice ? 'bg-nexus-primary/5 border-nexus-primary/20' : ''
                  )}
                >
                  <td className={cn('py-2.5 px-2 text-right font-mono', row.inTheMoney ? 'text-nexus-up font-bold' : 'text-nexus-text')}>${row.callPrice.toFixed(2)}</td>
                  <td className="py-2.5 px-2 text-right font-mono text-nexus-text-muted text-xs">{row.callIV}%</td>
                  <td className="py-2.5 px-2 text-right font-mono text-nexus-text-muted text-xs">{(row.callOI / 1000).toFixed(1)}k</td>
                  <td className="py-2.5 px-2 text-right font-mono text-nexus-text-muted text-xs">{(row.callVol / 1000).toFixed(1)}k</td>
                  <td className={cn('py-2.5 px-3 text-center font-bold font-mono', row.strike === strikePrice ? 'text-nexus-primary text-base' : 'text-nexus-text')}>${row.strike}</td>
                  <td className={cn('py-2.5 px-2 text-right font-mono', !row.inTheMoney ? 'text-nexus-down font-bold' : 'text-nexus-text')}>${row.putPrice.toFixed(2)}</td>
                  <td className="py-2.5 px-2 text-right font-mono text-nexus-text-muted text-xs">{row.putIV}%</td>
                  <td className="py-2.5 px-2 text-right font-mono text-nexus-text-muted text-xs">{(row.putOI / 1000).toFixed(1)}k</td>
                  <td className="py-2.5 px-2 text-right font-mono text-nexus-text-muted text-xs">{(row.putVol / 1000).toFixed(1)}k</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-nexus-text-dim mt-3">ITM calls highlighted in green · ITM puts highlighted in red · Selected strike highlighted in blue</p>
      </div>

      {/* ── Section 4: P&L Diagram ── */}
      <div className="nexus-card p-6">
        <SectionHeader icon={Activity} title="P&L Diagram" subtitle={`${optionType.toUpperCase()} ${strikePrice} — profit/loss at expiry`} />

        <div className="flex items-center gap-6 mb-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-nexus-primary" />
            <span className="text-nexus-text-muted">P&L per contract (×100 shares)</span>
          </div>
          <div>
            <span className="text-nexus-text-muted">Max Loss: </span>
            <span className="font-mono font-bold text-nexus-down">${(activeResult.price * 100).toFixed(2)}</span>
          </div>
          <div>
            <span className="text-nexus-text-muted">Current Premium: </span>
            <span className="font-mono font-bold text-nexus-primary">${activeResult.price.toFixed(2)}</span>
          </div>
        </div>

        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={pnlData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
            <defs>
              <linearGradient id="pnlGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#ff3366" />
                <stop offset="50%" stopColor="#00d4ff" />
                <stop offset="100%" stopColor="#00ff88" />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" strokeOpacity={0.5} />
            <XAxis dataKey="price" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false}
              tickFormatter={v => `$${v}`} interval={9} />
            <YAxis tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false}
              tickFormatter={v => `$${v}`} width={55} />
            <Tooltip
              contentStyle={{ background: '#111827', border: '1px solid #1e2d45', borderRadius: '12px', fontSize: 12 }}
              formatter={(v: any) => [`$${parseFloat(v).toFixed(2)}`, 'P&L']}
              labelFormatter={l => `Underlying: $${l}`}
            />
            <ReferenceLine y={0} stroke="#64748b" strokeDasharray="4 4" />
            <ReferenceLine x={`${spotPrice.toFixed(0)}`} stroke="#00d4ff" strokeDasharray="4 4" label={{ value: 'Current', fill: '#00d4ff', fontSize: 10 }} />
            <ReferenceLine x={`${strikePrice.toFixed(0)}`} stroke="#7c3aed" strokeDasharray="4 4" label={{ value: 'Strike', fill: '#7c3aed', fontSize: 10 }} />
            <Line type="monotone" dataKey="pnl" stroke="url(#pnlGrad)" strokeWidth={2.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* ── Section 5: Earnings Analyzer ── */}
      <div className="nexus-card p-6">
        <SectionHeader icon={Brain} title="Earnings Analyzer" subtitle="AI-powered options strategy for upcoming earnings events" />

        <div className="flex gap-3 mb-6">
          <div className="flex-1">
            <label className={labelClass}>Ticker Symbol</label>
            <input
              type="text"
              value={earningsTicker}
              onChange={e => setEarningsTicker(e.target.value.toUpperCase())}
              className={inputClass}
              placeholder="AAPL"
            />
          </div>
          <div className="flex-1">
            <label className={labelClass}>Earnings Date</label>
            <input
              type="date"
              value={earningsDate}
              onChange={e => setEarningsDate(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={analyzeEarnings}
              disabled={aiLoading}
              className={cn(
                'flex items-center gap-2 h-9 px-5 rounded-xl text-sm font-semibold border transition-all',
                aiLoading
                  ? 'bg-nexus-secondary/10 text-nexus-secondary border-nexus-secondary/20 cursor-wait'
                  : 'bg-nexus-secondary/20 text-nexus-secondary border-nexus-secondary/40 hover:bg-nexus-secondary/30'
              )}
            >
              <Brain className={cn('w-4 h-4', aiLoading && 'animate-pulse')} />
              {aiLoading ? 'Analyzing...' : 'Analyze with AI'}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {aiResult && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="space-y-4"
            >
              {/* Expected Move Banner */}
              <div className="flex gap-4">
                <div className="flex-1 nexus-card bg-nexus-secondary/5 border-nexus-secondary/20 p-4">
                  <p className="text-xs text-nexus-text-dim uppercase tracking-wide mb-1">Expected Move</p>
                  <p className="text-3xl font-bold font-mono text-nexus-secondary">{aiResult.expectedMove || '±8.2%'}</p>
                  <p className="text-xs text-nexus-text-muted mt-1">Implied by options market · ${aiResult.impliedMove || 'N/A'} per share</p>
                </div>
                <div className="flex-1 nexus-card bg-nexus-primary/5 border-nexus-primary/20 p-4">
                  <p className="text-xs text-nexus-text-dim uppercase tracking-wide mb-1">AI Recommendation</p>
                  <p className="text-sm font-bold text-nexus-primary leading-snug">{aiResult.recommendation || 'Straddle — buy both call & put at ATM strike'}</p>
                </div>
              </div>

              {/* Historical Beats/Misses Table */}
              {aiResult.historicalData && (
                <div className="nexus-card p-4">
                  <h3 className="text-sm font-bold text-nexus-text mb-3">Historical Earnings Performance</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-nexus-border text-[11px] text-nexus-text-dim uppercase tracking-wide">
                          {['Quarter', 'Result', 'EPS Est.', 'EPS Actual', 'Stock Move'].map(h => (
                            <th key={h} className="text-left pb-2 pr-4 font-medium">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {aiResult.historicalData.map((row: any, i: number) => (
                          <tr key={i} className="border-b border-nexus-border/40 hover:bg-nexus-border/20 transition-colors">
                            <td className="py-2 pr-4 font-mono text-nexus-text-muted text-xs">{row.quarter}</td>
                            <td className="py-2 pr-4">
                              <span className={cn('text-xs font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 w-fit',
                                row.result === 'Beat'
                                  ? 'bg-nexus-up/20 text-nexus-up'
                                  : 'bg-nexus-down/20 text-nexus-down'
                              )}>
                                {row.result === 'Beat' ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                                {row.result}
                              </span>
                            </td>
                            <td className="py-2 pr-4 font-mono text-nexus-text-muted">${row.epsEstimate}</td>
                            <td className={cn('py-2 pr-4 font-mono font-bold', row.result === 'Beat' ? 'text-nexus-up' : 'text-nexus-down')}>${row.epsActual}</td>
                            <td className={cn('py-2 font-mono font-bold', row.move.startsWith('+') ? 'text-nexus-up' : 'text-nexus-down')}>{row.move}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="flex items-center gap-6 mt-3 pt-3 border-t border-nexus-border text-xs text-nexus-text-muted">
                    <span>Beats: <span className="text-nexus-up font-bold">{aiResult.historicalData.filter((r: any) => r.result === 'Beat').length}</span></span>
                    <span>Misses: <span className="text-nexus-down font-bold">{aiResult.historicalData.filter((r: any) => r.result === 'Miss').length}</span></span>
                    <span>Beat Rate: <span className="text-nexus-primary font-bold">{((aiResult.historicalData.filter((r: any) => r.result === 'Beat').length / aiResult.historicalData.length) * 100).toFixed(0)}%</span></span>
                  </div>
                </div>
              )}

              {/* Key Metrics */}
              {aiResult.keyMetrics && (
                <div className="nexus-card p-4">
                  <h3 className="text-sm font-bold text-nexus-text mb-3">Key Metrics to Watch</h3>
                  <div className="flex flex-wrap gap-2">
                    {aiResult.keyMetrics.map((metric: string, i: number) => (
                      <span key={i} className="flex items-center gap-1.5 px-3 py-1.5 bg-nexus-primary/10 border border-nexus-primary/20 rounded-xl text-xs text-nexus-primary">
                        <Zap className="w-3 h-3" />
                        {metric}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Risk Note */}
              {aiResult.riskNote && (
                <div className="flex items-start gap-3 p-4 bg-nexus-secondary/5 border border-nexus-secondary/20 rounded-xl">
                  <AlertCircle className="w-4 h-4 text-nexus-secondary flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-nexus-text-muted leading-relaxed">{aiResult.riskNote}</p>
                </div>
              )}

              {aiResult.source === 'mock' && (
                <p className="text-[11px] text-nexus-text-dim flex items-center gap-1.5">
                  <AlertCircle className="w-3 h-3" />
                  Showing simulated analysis — connect Gemini API for live AI insights
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

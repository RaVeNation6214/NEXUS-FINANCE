'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LineChart, Line, AreaChart, Area, ComposedChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ReferenceLine, Cell,
} from 'recharts';
import {
  Brain, TrendingUp, TrendingDown, RefreshCw, ChevronDown,
  Zap, AlertTriangle, Target, Shield, Activity, BarChart3,
  ArrowUp, ArrowDown, Loader2, Minus, Sparkles,
} from 'lucide-react';
import { useCandles } from '@/lib/use-market-data';
import {
  computeRSI,
  computeMACD,
  computeBollingerBands,
  computeSMA,
} from '@/lib/indicators';
import type { TradingSignalResponse, AiAnalysis } from '@/app/api/trading-signal/route';
import type { ManipulationAlert } from '@/lib/indicators';

// ── Constants ─────────────────────────────────────────────────────────────────

const SYMBOLS = ['BTC-USD', 'ETH-USD', 'AAPL', 'NVDA', 'MSFT', 'TSLA', 'SOL-USD', 'SPY'];

type SignalType = 'STRONG_BUY' | 'BUY' | 'HOLD' | 'SELL' | 'STRONG_SELL';

const SIGNAL_META: Record<SignalType, {
  label: string;
  color: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
  Icon: typeof TrendingUp;
}> = {
  STRONG_BUY:  { label: 'STRONG BUY',  color: '#00ff88', textClass: 'text-nexus-up',      bgClass: 'bg-nexus-up/10',      borderClass: 'border-nexus-up/50',      Icon: TrendingUp   },
  BUY:         { label: 'BUY',         color: '#00ff88', textClass: 'text-nexus-up',      bgClass: 'bg-nexus-up/10',      borderClass: 'border-nexus-up/30',      Icon: TrendingUp   },
  HOLD:        { label: 'HOLD',        color: '#00d4ff', textClass: 'text-nexus-primary', bgClass: 'bg-nexus-primary/10', borderClass: 'border-nexus-primary/30', Icon: Minus        },
  SELL:        { label: 'SELL',        color: '#ff3366', textClass: 'text-nexus-down',    bgClass: 'bg-nexus-down/10',    borderClass: 'border-nexus-down/30',    Icon: TrendingDown },
  STRONG_SELL: { label: 'STRONG SELL', color: '#ff3366', textClass: 'text-nexus-down',    bgClass: 'bg-nexus-down/10',    borderClass: 'border-nexus-down/50',    Icon: TrendingDown },
};

const RISK_META = {
  low:    { label: 'Low Risk',    textClass: 'text-nexus-up',      bgClass: 'bg-nexus-up/10',      borderClass: 'border-nexus-up/30'      },
  medium: { label: 'Medium Risk', textClass: 'text-yellow-400',    bgClass: 'bg-yellow-400/10',    borderClass: 'border-yellow-400/30'    },
  high:   { label: 'High Risk',   textClass: 'text-nexus-down',    bgClass: 'bg-nexus-down/10',    borderClass: 'border-nexus-down/30'    },
};

const SEVERITY_META = {
  high:   { textClass: 'text-nexus-down',    bgClass: 'bg-nexus-down/10',    borderClass: 'border-nexus-down/20'    },
  medium: { textClass: 'text-yellow-400',    bgClass: 'bg-yellow-400/10',    borderClass: 'border-yellow-400/20'    },
  low:    { textClass: 'text-nexus-primary', bgClass: 'bg-nexus-primary/10', borderClass: 'border-nexus-primary/20' },
};

// ── Utility ───────────────────────────────────────────────────────────────────

function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}

function fmt(n: number, decimals = 2): string {
  if (!isFinite(n)) return '—';
  return n.toFixed(decimals);
}

function fmtPrice(n: number): string {
  if (!isFinite(n) || n === 0) return '—';
  if (n >= 1000) return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (n >= 1) return `$${n.toFixed(2)}`;
  return `$${n.toFixed(4)}`;
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-nexus-surface/80', className)} />;
}

function CardSkeleton() {
  return (
    <div className="bg-nexus-surface border border-nexus-border rounded-2xl p-6 space-y-4">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-4 w-48" />
    </div>
  );
}

// ── RSI Gauge ─────────────────────────────────────────────────────────────────

function RSIGauge({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(100, value));
  const color = pct < 30 ? '#00ff88' : pct > 70 ? '#ff3366' : '#00d4ff';
  const label = pct < 30 ? 'Oversold' : pct > 70 ? 'Overbought' : 'Neutral';
  const labelColor = pct < 30 ? 'text-nexus-up' : pct > 70 ? 'text-nexus-down' : 'text-nexus-primary';

  return (
    <div className="bg-nexus-surface border border-nexus-border rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-nexus-text-muted uppercase tracking-wider">RSI (14)</span>
        <span className={cn('text-xs font-bold px-2 py-0.5 rounded-full border', labelColor,
          pct < 30 ? 'bg-nexus-up/10 border-nexus-up/20' :
          pct > 70 ? 'bg-nexus-down/10 border-nexus-down/20' :
          'bg-nexus-primary/10 border-nexus-primary/20'
        )}>
          {label}
        </span>
      </div>
      <div className="text-center">
        <span className="text-3xl font-black font-mono" style={{ color }}>{fmt(value, 1)}</span>
      </div>
      {/* Track with gradient */}
      <div className="relative h-3 rounded-full overflow-hidden bg-nexus-bg">
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: 'linear-gradient(90deg, #00ff88 0%, #00d4ff 50%, #ff3366 100%)',
          }}
        />
        {/* Thumb */}
        <div
          className="absolute top-0 h-full w-1 bg-white rounded-full shadow-lg transition-all duration-700"
          style={{ left: `calc(${pct}% - 2px)` }}
        />
      </div>
      <div className="flex justify-between text-[10px] text-nexus-text-dim">
        <span>0 — Oversold</span>
        <span>50</span>
        <span>Overbought — 100</span>
      </div>
    </div>
  );
}

// ── BB Position Meter ─────────────────────────────────────────────────────────

function BBPositionMeter({ position, upper, middle, lower }: { position: number; upper: number; middle: number; lower: number }) {
  const pct = Math.max(0, Math.min(100, position * 100));
  const color = pct < 15 ? '#00ff88' : pct > 85 ? '#ff3366' : '#7c3aed';

  return (
    <div className="bg-nexus-surface border border-nexus-border rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-nexus-text-muted uppercase tracking-wider">BB Position</span>
        <span className="text-xs font-mono font-bold text-nexus-secondary">{fmt(pct, 1)}%</span>
      </div>
      <div className="space-y-2">
        <div className="flex justify-between text-xs text-nexus-text-dim">
          <span>Upper: <span className="text-nexus-text font-mono">{fmtPrice(upper)}</span></span>
          <span>Lower: <span className="text-nexus-text font-mono">{fmtPrice(lower)}</span></span>
        </div>
        <div className="relative h-3 rounded-full bg-nexus-bg overflow-hidden">
          <div className="absolute inset-0 rounded-full bg-gradient-to-r from-nexus-up/30 via-nexus-secondary/30 to-nexus-down/30" />
          <div
            className="absolute top-0 h-full w-1.5 rounded-full transition-all duration-700 shadow-lg"
            style={{ left: `calc(${pct}% - 3px)`, background: color }}
          />
        </div>
        <div className="text-center text-xs text-nexus-text-dim">
          Mid: <span className="text-nexus-text font-mono">{fmtPrice(middle)}</span>
        </div>
      </div>
    </div>
  );
}

// ── SMA Badges ────────────────────────────────────────────────────────────────

function SMABadges({ priceVsSma20, priceVsSma50, priceVsSma200 }: { priceVsSma20: number; priceVsSma50: number; priceVsSma200: number }) {
  const items = [
    { label: 'SMA 20',  pct: priceVsSma20  },
    { label: 'SMA 50',  pct: priceVsSma50  },
    { label: 'SMA 200', pct: priceVsSma200 },
  ];

  return (
    <div className="bg-nexus-surface border border-nexus-border rounded-2xl p-4 space-y-3">
      <span className="text-xs font-semibold text-nexus-text-muted uppercase tracking-wider">Price vs SMAs</span>
      <div className="space-y-2">
        {items.map(({ label, pct }) => {
          const isAbove = pct >= 0;
          return (
            <div key={label} className="flex items-center justify-between">
              <span className="text-xs text-nexus-text-dim">{label}</span>
              <span className={cn(
                'flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border',
                isAbove
                  ? 'text-nexus-up bg-nexus-up/10 border-nexus-up/20'
                  : 'text-nexus-down bg-nexus-down/10 border-nexus-down/20'
              )}>
                {isAbove ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
                {fmt(Math.abs(pct), 2)}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── MACD Mini Card ────────────────────────────────────────────────────────────

function MACDCard({ macd, signal, histogram }: { macd: number; signal: number; histogram: number }) {
  const isBullish = histogram >= 0;
  return (
    <div className="bg-nexus-surface border border-nexus-border rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-nexus-text-muted uppercase tracking-wider">MACD</span>
        <span className={cn('text-xs font-bold px-2 py-0.5 rounded-full border',
          isBullish
            ? 'text-nexus-up bg-nexus-up/10 border-nexus-up/20'
            : 'text-nexus-down bg-nexus-down/10 border-nexus-down/20'
        )}>
          {isBullish ? 'Bullish' : 'Bearish'}
        </span>
      </div>
      <div className="space-y-1.5">
        {[
          { label: 'MACD',      val: macd,      color: 'text-nexus-primary' },
          { label: 'Signal',    val: signal,    color: 'text-yellow-400'    },
          { label: 'Histogram', val: histogram, color: isBullish ? 'text-nexus-up' : 'text-nexus-down' },
        ].map(({ label, val, color }) => (
          <div key={label} className="flex justify-between items-center">
            <span className="text-xs text-nexus-text-dim">{label}</span>
            <span className={cn('text-xs font-mono font-bold', color)}>{fmt(val, 4)}</span>
          </div>
        ))}
      </div>
      {/* Histogram bar */}
      <div className="relative h-2 rounded-full bg-nexus-bg overflow-hidden">
        <div
          className="absolute top-0 h-full rounded-full transition-all duration-700"
          style={{
            width: `${Math.min(100, Math.abs(histogram) * 5000)}%`,
            background: isBullish ? '#00ff88' : '#ff3366',
            left: isBullish ? '50%' : undefined,
            right: isBullish ? undefined : '50%',
          }}
        />
        <div className="absolute top-0 bottom-0 left-1/2 w-px bg-nexus-border" />
      </div>
    </div>
  );
}

// ── Custom Chart Tooltip ──────────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-nexus-card border border-nexus-border rounded-xl p-3 shadow-2xl text-xs backdrop-blur-sm">
      <p className="text-nexus-text-muted mb-2 font-medium">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2 mb-1">
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color }} />
          <span className="text-nexus-text-dim capitalize">{p.name}:</span>
          <span className="text-nexus-text font-mono font-semibold ml-auto pl-2">
            {typeof p.value === 'number' ? p.value.toFixed(2) : p.value}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Confidence Arc ────────────────────────────────────────────────────────────

function ConfidenceArc({ value, color }: { value: number; color: string }) {
  const size = 140;
  const r = 54;
  const cx = size / 2;
  const cy = size / 2;
  // Arc spans from -210deg to 30deg (240deg sweep), bottom-heavy
  const startAngle = -210;
  const sweepAngle = 240;
  const endAngle = startAngle + sweepAngle * (value / 100);

  function polarToXY(angle: number, radius: number) {
    const rad = (angle * Math.PI) / 180;
    return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
  }

  const start = polarToXY(startAngle, r);
  const end = polarToXY(endAngle, r);
  const trackEnd = polarToXY(startAngle + sweepAngle, r);
  const largeArc = sweepAngle * (value / 100) > 180 ? 1 : 0;
  const trackLargeArc = sweepAngle > 180 ? 1 : 0;

  const trackPath = `M ${start.x} ${start.y} A ${r} ${r} 0 ${trackLargeArc} 1 ${trackEnd.x} ${trackEnd.y}`;
  const valuePath = value > 0
    ? `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`
    : '';

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <path d={trackPath} stroke="#1e2d45" strokeWidth={10} fill="none" strokeLinecap="round" />
        {valuePath && (
          <path
            d={valuePath}
            stroke={color}
            strokeWidth={10}
            fill="none"
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 6px ${color}80)` }}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-black font-mono" style={{ color }}>{value}%</span>
        <span className="text-[10px] text-nexus-text-dim mt-0.5">confidence</span>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function TradingIntelligencePage() {
  const [selectedSymbol, setSelectedSymbol] = useState('BTC-USD');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [signalData, setSignalData] = useState<TradingSignalResponse | null>(null);
  const [signalLoading, setSignalLoading] = useState(false);
  const [signalError, setSignalError] = useState<string | null>(null);

  const { candles, loading: candlesLoading } = useCandles(selectedSymbol);

  // ── Fetch trading signal from API ─────────────────────────────────────────

  const fetchSignal = useCallback(async (sym: string) => {
    setSignalLoading(true);
    setSignalError(null);
    try {
      const res = await fetch(`/api/trading-signal?symbol=${encodeURIComponent(sym)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: TradingSignalResponse = await res.json();
      setSignalData(data);
    } catch (err) {
      setSignalError('Failed to load trading signal. Please try again.');
      setSignalData(null);
    } finally {
      setSignalLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSignal(selectedSymbol);
  }, [selectedSymbol, fetchSignal]);

  // ── Chart data built from raw candles ─────────────────────────────────────

  const chartData = useMemo(() => {
    if (candles.length < 60) return [];
    const closes = candles.map((c) => c.close);
    const rsiSeries = computeRSI(closes);
    const macdData = computeMACD(closes);
    const bb = computeBollingerBands(closes);
    const sma20 = computeSMA(closes, 20);
    const slice = candles.slice(-60);
    const startIdx = candles.length - 60;
    return slice.map((c, i) => {
      const idx = startIdx + i;
      return {
        date: new Date(c.ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        price: c.close,
        rsi: rsiSeries[idx],
        macd: macdData.macd[idx],
        macdSignal: macdData.signal[idx],
        histogram: macdData.histogram[idx],
        bbUpper: bb.upper[idx],
        bbLower: bb.lower[idx],
        bbMiddle: bb.middle[idx],
        sma20: sma20[idx],
        isUp: c.close >= c.open,
      };
    });
  }, [candles]);

  // ── Derived display values ────────────────────────────────────────────────

  const signal = signalData?.signal ?? 'HOLD';
  const sigMeta = SIGNAL_META[signal as SignalType] ?? SIGNAL_META.HOLD;
  const confidence = signalData?.confidence ?? 50;
  const ind = signalData?.indicators;
  const ai = signalData?.aiAnalysis;
  const alerts = signalData?.manipulationAlerts ?? [];
  const reasons = signalData?.reasons ?? [];
  const isLoading = signalLoading || candlesLoading;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="p-6 space-y-6 min-h-screen">

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-nexus-primary/10 border border-nexus-primary/20 flex items-center justify-center flex-shrink-0">
            <Brain className="w-5 h-5 text-nexus-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-nexus-text">Trading Intelligence</h1>
            <p className="text-xs text-nexus-text-dim">AI-powered signals via Gemini · Real-time indicators</p>
          </div>
          <span className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-nexus-primary/10 border border-nexus-primary/30 text-nexus-primary">
            <Sparkles className="w-3 h-3" /> Gemini AI
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Symbol selector */}
          <div className="relative">
            <button
              onClick={() => setDropdownOpen((o) => !o)}
              className="flex items-center gap-2 px-4 py-2.5 bg-nexus-surface border border-nexus-border rounded-xl hover:border-nexus-primary/40 transition-all text-sm font-semibold text-nexus-text"
            >
              <Activity className="w-4 h-4 text-nexus-primary" />
              {selectedSymbol}
              <ChevronDown className={cn('w-4 h-4 text-nexus-text-muted transition-transform duration-200', dropdownOpen && 'rotate-180')} />
            </button>
            <AnimatePresence>
              {dropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.97 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-full mt-2 w-44 bg-nexus-surface border border-nexus-border-light rounded-xl shadow-2xl z-50 overflow-hidden py-1"
                >
                  {SYMBOLS.map((sym) => (
                    <button
                      key={sym}
                      onClick={() => { setSelectedSymbol(sym); setDropdownOpen(false); }}
                      className={cn(
                        'w-full text-left px-4 py-2.5 text-sm transition-colors hover:bg-nexus-primary/5',
                        sym === selectedSymbol ? 'text-nexus-primary font-semibold bg-nexus-primary/5' : 'text-nexus-text-muted'
                      )}
                    >
                      {sym}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            onClick={() => fetchSignal(selectedSymbol)}
            disabled={isLoading}
            className="p-2.5 bg-nexus-surface border border-nexus-border rounded-xl hover:border-nexus-primary/40 transition-all text-nexus-text-muted hover:text-nexus-primary disabled:opacity-50"
            title="Refresh signal"
          >
            <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} />
          </button>
        </div>
      </div>

      {/* ── Error Banner ─────────────────────────────────────────────────── */}
      <AnimatePresence>
        {signalError && (
          <motion.div
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="flex items-center gap-3 px-4 py-3 bg-nexus-down/10 border border-nexus-down/20 rounded-xl text-sm text-nexus-down"
          >
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            {signalError}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Signal Hero Card ──────────────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.div key="hero-skeleton" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <CardSkeleton />
          </motion.div>
        ) : (
          <motion.div
            key={`hero-${selectedSymbol}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="bg-nexus-surface border border-nexus-border rounded-2xl p-6"
          >
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">

              {/* Signal badge + confidence arc */}
              <div className="flex flex-col items-center gap-4">
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 18 }}
                  className={cn(
                    'px-8 py-3 rounded-2xl border-2 text-2xl font-black tracking-widest',
                    sigMeta.bgClass, sigMeta.borderClass, sigMeta.textClass
                  )}
                >
                  {sigMeta.label}
                </motion.div>
                <ConfidenceArc value={confidence} color={sigMeta.color} />
              </div>

              {/* Confidence bar + targets */}
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs text-nexus-text-dim mb-1.5">
                    <span>Signal Strength</span>
                    <span className={sigMeta.textClass}>{confidence}%</span>
                  </div>
                  <div className="h-2.5 bg-nexus-bg rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${confidence}%` }}
                      transition={{ duration: 0.9, ease: 'easeOut' }}
                      className="h-full rounded-full"
                      style={{ background: `linear-gradient(90deg, ${sigMeta.color}70, ${sigMeta.color})` }}
                    />
                  </div>
                </div>

                {ind && (
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'RSI (14)',   value: fmt(ind.rsi),              color: ind.rsi < 30 ? 'text-nexus-up' : ind.rsi > 70 ? 'text-nexus-down' : 'text-nexus-primary' },
                      { label: 'BB Pos',     value: `${fmt(ind.bbPosition * 100)}%`, color: 'text-nexus-secondary' },
                      { label: 'MACD Hist',  value: fmt(ind.macdHistogram, 4), color: ind.macdHistogram >= 0 ? 'text-nexus-up' : 'text-nexus-down' },
                      { label: 'Hist. Vol',  value: `${fmt(ind.historicalVol)}%`, color: 'text-yellow-400' },
                    ].map(({ label, value, color }) => (
                      <div key={label} className="bg-nexus-bg rounded-xl p-3 border border-nexus-border text-center">
                        <p className="text-[10px] text-nexus-text-dim uppercase tracking-wide mb-1">{label}</p>
                        <p className={cn('text-sm font-mono font-bold', color)}>{value}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Signal reasons */}
              <div className="space-y-2">
                <p className="text-[10px] font-semibold text-nexus-text-muted uppercase tracking-wider mb-3">
                  Signal Reasons
                </p>
                {reasons.length === 0 ? (
                  <p className="text-xs text-nexus-text-dim italic">No reasons available.</p>
                ) : (
                  reasons.slice(0, 6).map((reason, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.06 }}
                      className={cn(
                        'flex items-start gap-2 text-xs text-nexus-text-dim rounded-lg px-3 py-2 border',
                        sigMeta.bgClass, sigMeta.borderClass.replace('border-', 'border-').replace('/30', '/15').replace('/50', '/20')
                      )}
                    >
                      <span className={cn('mt-0.5 shrink-0 w-1.5 h-1.5 rounded-full mt-1', sigMeta.bgClass.replace('/10', ''), sigMeta.textClass)} style={{ background: sigMeta.color }} />
                      {reason}
                    </motion.div>
                  ))
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Indicator Grid ────────────────────────────────────────────────── */}
      <div>
        <h2 className="text-sm font-semibold text-nexus-text-muted uppercase tracking-wider mb-3">Indicator Snapshot</h2>
        {isLoading || !ind ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: 0.1 }}
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
          >
            <RSIGauge value={ind.rsi} />
            <MACDCard macd={ind.macd} signal={ind.macdSignal} histogram={ind.macdHistogram} />
            <BBPositionMeter position={ind.bbPosition} upper={ind.bbUpper} middle={ind.bbMiddle} lower={ind.bbLower} />
            <div className="md:col-span-2 xl:col-span-3">
              <SMABadges priceVsSma20={ind.priceVsSma20} priceVsSma50={ind.priceVsSma50} priceVsSma200={ind.priceVsSma200} />
            </div>
          </motion.div>
        )}
      </div>

      {/* ── Charts Row ───────────────────────────────────────────────────── */}
      <div>
        <h2 className="text-sm font-semibold text-nexus-text-muted uppercase tracking-wider mb-3">Technical Charts (60 sessions)</h2>
        {candlesLoading || chartData.length === 0 ? (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-nexus-surface border border-nexus-border rounded-2xl p-4 space-y-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-48 w-full" />
              </div>
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: 0.15 }}
            className="grid grid-cols-1 xl:grid-cols-3 gap-4"
          >
            {/* RSI Chart */}
            <div className="bg-nexus-surface border border-nexus-border rounded-2xl p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-nexus-text">RSI (14)</h3>
                {ind && (
                  <span className={cn('text-xs font-bold px-2 py-0.5 rounded-full border',
                    ind.rsi < 30 ? 'text-nexus-up bg-nexus-up/10 border-nexus-up/20' :
                    ind.rsi > 70 ? 'text-nexus-down bg-nexus-down/10 border-nexus-down/20' :
                    'text-nexus-primary bg-nexus-primary/10 border-nexus-primary/20'
                  )}>
                    {fmt(ind.rsi, 1)}
                  </span>
                )}
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={chartData} margin={{ left: -24, right: 4, top: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2d4530" />
                  <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 9 }} interval={14} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 9 }} />
                  <Tooltip content={<ChartTooltip />} />
                  <ReferenceLine y={70} stroke="#ff3366" strokeDasharray="4 4" strokeOpacity={0.6} />
                  <ReferenceLine y={30} stroke="#00ff88" strokeDasharray="4 4" strokeOpacity={0.6} />
                  <ReferenceLine y={50} stroke="#1e2d45" strokeDasharray="2 4" />
                  <Line type="monotone" dataKey="rsi" stroke="#00d4ff" strokeWidth={2} dot={false} name="RSI" />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* MACD Chart */}
            <div className="bg-nexus-surface border border-nexus-border rounded-2xl p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-nexus-text">MACD (12,26,9)</h3>
                {ind && (
                  <span className={cn('text-xs font-bold px-2 py-0.5 rounded-full border',
                    ind.macdHistogram > 0
                      ? 'text-nexus-up bg-nexus-up/10 border-nexus-up/20'
                      : 'text-nexus-down bg-nexus-down/10 border-nexus-down/20'
                  )}>
                    {fmt(ind.macdHistogram, 4)}
                  </span>
                )}
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <ComposedChart data={chartData} margin={{ left: -24, right: 4, top: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2d4530" />
                  <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 9 }} interval={14} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 9 }} />
                  <Tooltip content={<ChartTooltip />} />
                  <ReferenceLine y={0} stroke="#1e2d45" />
                  <Bar dataKey="histogram" name="Histogram" radius={[1, 1, 0, 0]}>
                    {chartData.map((d, i) => (
                      <Cell key={i} fill={(d.histogram ?? 0) >= 0 ? '#00ff8850' : '#ff336650'} />
                    ))}
                  </Bar>
                  <Line type="monotone" dataKey="macd" stroke="#00d4ff" strokeWidth={2} dot={false} name="MACD" />
                  <Line type="monotone" dataKey="macdSignal" stroke="#f59e0b" strokeWidth={1.5} dot={false} name="Signal" strokeDasharray="4 2" />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* Bollinger Bands Chart */}
            <div className="bg-nexus-surface border border-nexus-border rounded-2xl p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-nexus-text">Bollinger Bands (20,2σ)</h3>
                {ind && (
                  <span className="text-xs font-mono text-nexus-secondary font-semibold">
                    {fmt(ind.bbPosition * 100)}%
                  </span>
                )}
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={chartData} margin={{ left: -24, right: 4, top: 4, bottom: 0 }}>
                  <defs>
                    <linearGradient id="bbFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.15} />
                      <stop offset="100%" stopColor="#7c3aed" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2d4530" />
                  <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 9 }} interval={14} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 9 }} domain={['auto', 'auto']} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="bbUpper" stroke="#7c3aed60" fill="url(#bbFill)" strokeWidth={1} name="Upper" />
                  <Area type="monotone" dataKey="bbLower" stroke="#7c3aed60" fill="#7c3aed05" strokeWidth={1} name="Lower" />
                  <Line type="monotone" dataKey="bbMiddle" stroke="#7c3aed" strokeWidth={1} dot={false} strokeDasharray="4 3" name="Middle" />
                  <Line type="monotone" dataKey="price" stroke="#00d4ff" strokeWidth={2} dot={false} name="Price" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        )}
      </div>

      {/* ── AI Analysis Card ──────────────────────────────────────────────── */}
      <div>
        <h2 className="text-sm font-semibold text-nexus-text-muted uppercase tracking-wider mb-3">
          Gemini AI Analysis
        </h2>
        {isLoading || !ai ? (
          <CardSkeleton />
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.1 }}
            className="bg-nexus-surface border border-nexus-border rounded-2xl p-6"
          >
            {/* Header row */}
            <div className="flex items-start justify-between gap-4 mb-5 flex-wrap">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-nexus-primary" />
                <h3 className="text-sm font-semibold text-nexus-text">AI Summary</h3>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {/* Risk level badge */}
                {(() => {
                  const rm = RISK_META[ai.riskLevel] ?? RISK_META.medium;
                  return (
                    <span className={cn('flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border', rm.textClass, rm.bgClass, rm.borderClass)}>
                      <Shield className="w-3 h-3" />
                      {rm.label}
                    </span>
                  );
                })()}
                {/* Price target */}
                {ai.priceTarget !== null && (
                  <span className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border text-nexus-up bg-nexus-up/10 border-nexus-up/20">
                    <Target className="w-3 h-3" />
                    Target: {fmtPrice(ai.priceTarget)}
                  </span>
                )}
                {/* Timeframe */}
                <span className="text-xs text-nexus-text-dim px-3 py-1 rounded-full border border-nexus-border bg-nexus-bg">
                  {ai.timeframe}
                </span>
              </div>
            </div>

            {/* Summary */}
            <p className="text-sm text-nexus-text-muted leading-relaxed mb-5">{ai.summary}</p>

            {/* Key insights */}
            {ai.keyInsights.length > 0 && (
              <div className="mb-5">
                <p className="text-[10px] font-semibold text-nexus-text-dim uppercase tracking-wider mb-2">Key Insights</p>
                <ul className="space-y-1.5">
                  {ai.keyInsights.map((insight, i) => (
                    <motion.li
                      key={i}
                      initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.07 }}
                      className="flex items-start gap-2 text-xs text-nexus-text-dim"
                    >
                      <span className="mt-1 w-1.5 h-1.5 rounded-full bg-nexus-primary flex-shrink-0" />
                      {insight}
                    </motion.li>
                  ))}
                </ul>
              </div>
            )}

            {/* Catalysts + Risks */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Catalysts */}
              {ai.catalysts.length > 0 && (
                <div className="bg-nexus-up/5 border border-nexus-up/15 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="w-3.5 h-3.5 text-nexus-up" />
                    <span className="text-[10px] font-semibold text-nexus-up uppercase tracking-wider">Catalysts</span>
                  </div>
                  <ul className="space-y-1.5">
                    {ai.catalysts.map((c, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-nexus-text-dim">
                        <span className="mt-1 w-1 h-1 rounded-full bg-nexus-up flex-shrink-0" />
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Risks */}
              {ai.risks.length > 0 && (
                <div className="bg-nexus-down/5 border border-nexus-down/15 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingDown className="w-3.5 h-3.5 text-nexus-down" />
                    <span className="text-[10px] font-semibold text-nexus-down uppercase tracking-wider">Risks</span>
                  </div>
                  <ul className="space-y-1.5">
                    {ai.risks.map((r, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-nexus-text-dim">
                        <span className="mt-1 w-1 h-1 rounded-full bg-nexus-down flex-shrink-0" />
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </div>

      {/* ── Manipulation Alerts ───────────────────────────────────────────── */}
      <div>
        <div className="flex items-center gap-3 mb-3">
          <h2 className="text-sm font-semibold text-nexus-text-muted uppercase tracking-wider">Manipulation Detection</h2>
          {!isLoading && (
            <span className={cn(
              'text-xs font-semibold px-2.5 py-0.5 rounded-full border',
              alerts.length === 0
                ? 'text-nexus-up bg-nexus-up/10 border-nexus-up/20'
                : 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20'
            )}>
              {alerts.length === 0 ? 'Clean' : `${alerts.length} Alert${alerts.length !== 1 ? 's' : ''}`}
            </span>
          )}
        </div>

        {isLoading ? (
          <CardSkeleton />
        ) : (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}
            className="bg-nexus-surface border border-nexus-border rounded-2xl p-4"
          >
            {alerts.length === 0 ? (
              <div className="flex items-center gap-3 bg-nexus-up/5 border border-nexus-up/15 rounded-xl p-4">
                <Shield className="w-5 h-5 text-nexus-up flex-shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-nexus-up">No anomalies detected</p>
                  <p className="text-xs text-nexus-text-dim mt-0.5">Volume and price action appear normal for {selectedSymbol}</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {alerts.map((alert: ManipulationAlert, i: number) => {
                  const sm = SEVERITY_META[alert.severity] ?? SEVERITY_META.low;
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.08 }}
                      className={cn('flex items-start gap-3 rounded-xl p-4 border', sm.bgClass, sm.borderClass)}
                    >
                      <AlertTriangle className={cn('w-4 h-4 mt-0.5 flex-shrink-0', sm.textClass)} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="text-xs font-bold text-nexus-text capitalize">
                            {alert.type.replace(/_/g, ' ')}
                          </span>
                          <span className={cn('text-[10px] uppercase font-bold px-2 py-0.5 rounded border', sm.textClass, sm.bgClass, sm.borderClass)}>
                            {alert.severity}
                          </span>
                        </div>
                        <p className="text-xs text-nexus-text-dim">{alert.message}</p>
                        <div className="flex gap-4 mt-1.5 text-[10px] text-nexus-text-dim">
                          <span>Price Δ: <span className="font-mono">{fmt(alert.priceChange, 2)}%</span></span>
                          <span>Vol: <span className="font-mono">{fmt(alert.volumeMultiplier, 2)}×</span></span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </div>

      {/* ── Reason Tags ───────────────────────────────────────────────────── */}
      {!isLoading && reasons.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
          className="bg-nexus-surface border border-nexus-border rounded-2xl p-4"
        >
          <p className="text-[10px] font-semibold text-nexus-text-dim uppercase tracking-wider mb-3">All Signal Reasons</p>
          <div className="flex flex-wrap gap-2">
            {reasons.map((reason, i) => (
              <motion.span
                key={i}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                className={cn(
                  'inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border',
                  sigMeta.textClass, sigMeta.bgClass,
                  sigMeta.borderClass.replace('/30', '/20').replace('/50', '/25')
                )}
              >
                <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: sigMeta.color }} />
                {reason}
              </motion.span>
            ))}
          </div>
        </motion.div>
      )}

      {/* ── Timestamp ─────────────────────────────────────────────────────── */}
      {signalData && (
        <p className="text-[10px] text-nexus-text-dim text-right">
          Signal computed at {new Date(signalData.cachedAt).toLocaleTimeString()} · Refreshes every 2 min
        </p>
      )}
    </div>
  );
}

'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts';
import {
  Globe, TrendingUp, TrendingDown, DollarSign, Calendar,
  ArrowUpRight, ArrowDownRight, Minus,
} from 'lucide-react';
import { formatCurrency, formatPercent } from '@/lib/utils';

// ─── Types ───────────────────────────────────────────────────────────────────

interface RegionData {
  name: string;
  gdp: number;
  inflation: number;
  cbRate: number;
  flag: string;
}

interface CentralBank {
  name: string;
  country: string;
  rate: number;
  trend: 'up' | 'down' | 'hold';
  lastChange: string;
}

interface Commodity {
  name: string;
  price: number;
  unit: string;
  change24h: number;
  icon: string;
}

interface MacroEvent {
  date: string;
  event: string;
  country: string;
  expected: string;
  previous: string;
  importance: 'high' | 'medium' | 'low';
}

interface CurrencyPair {
  pair: string;
  change: number;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const REGIONS: RegionData[] = [
  { name: 'Americas',         gdp: 2.6,  inflation: 3.2,  cbRate: 5.25, flag: '🌎' },
  { name: 'Europe',           gdp: 0.8,  inflation: 2.4,  cbRate: 4.50, flag: '🌍' },
  { name: 'Asia-Pacific',     gdp: 4.7,  inflation: 2.1,  cbRate: 1.85, flag: '🌏' },
  { name: 'Emerging Markets', gdp: 4.1,  inflation: 5.8,  cbRate: 6.20, flag: '📊' },
];

const CENTRAL_BANKS: CentralBank[] = [
  { name: 'Fed',   country: 'United States', rate: 5.25, trend: 'hold', lastChange: 'Jul 2023' },
  { name: 'ECB',   country: 'Euro Zone',     rate: 4.50, trend: 'hold', lastChange: 'Sep 2023' },
  { name: 'BoJ',   country: 'Japan',         rate: 0.10, trend: 'up',   lastChange: 'Mar 2024' },
  { name: 'BoE',   country: 'United Kingdom',rate: 5.25, trend: 'hold', lastChange: 'Aug 2023' },
  { name: 'PBoC',  country: 'China',         rate: 3.45, trend: 'down', lastChange: 'Aug 2023' },
  { name: 'RBA',   country: 'Australia',     rate: 4.35, trend: 'hold', lastChange: 'Nov 2023' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const GLOBAL_INDICES_DATA = MONTHS.map((month, i) => ({
  month,
  SPY:    +(100 + i * 1.8  + Math.sin(i) * 2).toFixed(2),
  DAX:    +(100 + i * 1.4  + Math.cos(i) * 2.5).toFixed(2),
  NIKKEI: +(100 + i * 2.1  + Math.sin(i * 0.8) * 3).toFixed(2),
  FTSE:   +(100 + i * 0.9  + Math.cos(i * 1.2) * 1.8).toFixed(2),
  SSEC:   +(100 - i * 0.3  + Math.sin(i * 1.5) * 3.5).toFixed(2),
  SENSEX: +(100 + i * 2.4  + Math.cos(i * 0.6) * 2).toFixed(2),
}));

const COMMODITIES: Commodity[] = [
  { name: 'Gold',        price: 2384.00, unit: '/oz',   change24h: +0.82, icon: '🥇' },
  { name: 'Oil WTI',     price: 78.50,   unit: '/bbl',  change24h: -1.24, icon: '🛢️' },
  { name: 'Natural Gas', price: 2.15,    unit: '/MMBtu',change24h: -2.10, icon: '🔥' },
  { name: 'Copper',      price: 4.23,    unit: '/lb',   change24h: +0.48, icon: '🪙' },
  { name: 'Wheat',       price: 580.00,  unit: '/bu',   change24h: -0.65, icon: '🌾' },
];

const MACRO_EVENTS: MacroEvent[] = [
  { date: 'Mar 12', event: 'CPI (MoM)',           country: '🇺🇸 US',  expected: '0.3%',   previous: '0.3%',  importance: 'high'   },
  { date: 'Mar 13', event: 'PPI (MoM)',            country: '🇺🇸 US',  expected: '0.2%',   previous: '0.2%',  importance: 'medium' },
  { date: 'Mar 14', event: 'Retail Sales',         country: '🇺🇸 US',  expected: '0.6%',   previous: '-0.8%', importance: 'high'   },
  { date: 'Mar 18', event: 'ZEW Economic Sent.',   country: '🇩🇪 DE',  expected: '22.0',   previous: '19.9',  importance: 'medium' },
  { date: 'Mar 19', event: 'FOMC Rate Decision',   country: '🇺🇸 US',  expected: '5.25%',  previous: '5.25%', importance: 'high'   },
  { date: 'Mar 21', event: 'Flash PMI (Mfg)',      country: '🇪🇺 EU',  expected: '47.5',   previous: '46.5',  importance: 'medium' },
  { date: 'Mar 22', event: 'Tokyo CPI',            country: '🇯🇵 JP',  expected: '2.8%',   previous: '2.6%',  importance: 'medium' },
  { date: 'Mar 27', event: 'GDP (QoQ) Final',      country: '🇺🇸 US',  expected: '3.2%',   previous: '3.2%',  importance: 'high'   },
  { date: 'Mar 28', event: 'Core PCE Deflator',    country: '🇺🇸 US',  expected: '0.3%',   previous: '0.2%',  importance: 'high'   },
  { date: 'Mar 29', event: 'Unemployment Rate',    country: '🇬🇧 UK',  expected: '3.8%',   previous: '3.8%',  importance: 'medium' },
];

const CURRENCY_PAIRS: CurrencyPair[] = [
  { pair: 'EUR/USD', change: +0.21  },
  { pair: 'GBP/USD', change: -0.14  },
  { pair: 'USD/JPY', change: +0.55  },
  { pair: 'USD/CHF', change: +0.08  },
  { pair: 'AUD/USD', change: -0.33  },
  { pair: 'USD/CAD', change: +0.17  },
  { pair: 'NZD/USD', change: -0.28  },
  { pair: 'USD/CNY', change: +0.04  },
  { pair: 'USD/INR', change: -0.11  },
  { pair: 'USD/BRL', change: +0.42  },
  { pair: 'USD/MXN', change: -0.19  },
  { pair: 'USD/ZAR', change: +0.67  },
];

const YIELD_CURVE_DATA = [
  { maturity: '3M',  yield: 5.38 },
  { maturity: '6M',  yield: 5.33 },
  { maturity: '1Y',  yield: 5.06 },
  { maturity: '2Y',  yield: 4.68 },
  { maturity: '5Y',  yield: 4.36 },
  { maturity: '10Y', yield: 4.31 },
  { maturity: '30Y', yield: 4.45 },
];

const INDEX_COLORS: Record<string, string> = {
  SPY:    '#00d4ff',
  DAX:    '#00ff88',
  NIKKEI: '#7c3aed',
  FTSE:   '#f59e0b',
  SSEC:   '#ff3366',
  SENSEX: '#06b6d4',
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function TrendIcon({ trend }: { trend: 'up' | 'down' | 'hold' }) {
  if (trend === 'up')   return <ArrowUpRight   className="w-4 h-4 text-nexus-up"   />;
  if (trend === 'down') return <ArrowDownRight className="w-4 h-4 text-nexus-down" />;
  return <Minus className="w-4 h-4 text-nexus-text-dim" />;
}

function ImportanceBadge({ level }: { level: MacroEvent['importance'] }) {
  const styles = {
    high:   'bg-nexus-down/20 text-nexus-down border border-nexus-down/30',
    medium: 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30',
    low:    'bg-nexus-border text-nexus-text-dim border border-nexus-border-light',
  };
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide ${styles[level]}`}>
      {level}
    </span>
  );
}

function getCurrencyColor(change: number): string {
  if (change > 0.4)  return 'bg-nexus-up/40 text-nexus-up';
  if (change > 0.1)  return 'bg-nexus-up/20 text-nexus-up';
  if (change > -0.1) return 'bg-nexus-border text-nexus-text-muted';
  if (change > -0.4) return 'bg-nexus-down/20 text-nexus-down';
  return 'bg-nexus-down/40 text-nexus-down';
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function MacroPage() {
  const [activeIndex, setActiveIndex] = useState<string | null>(null);

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3"
      >
        <div className="w-10 h-10 rounded-xl bg-nexus-primary/10 border border-nexus-primary/20 flex items-center justify-center">
          <Globe className="w-5 h-5 text-nexus-primary" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-nexus-text">Global Macro Dashboard</h1>
          <p className="text-xs text-nexus-text-dim mt-0.5">Real-time macroeconomic overview & central bank tracker</p>
        </div>
      </motion.div>

      {/* ── Section 1: World Map Overview ── */}
      <section>
        <h2 className="text-sm font-semibold text-nexus-text-muted uppercase tracking-widest mb-3">
          Regional Overview
        </h2>
        <div className="grid grid-cols-4 gap-4">
          {REGIONS.map((region, i) => (
            <motion.div
              key={region.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="nexus-card p-5 hover:border-nexus-border-light transition-all"
            >
              <div className="flex items-center gap-2 mb-4">
                <span className="text-xl">{region.flag}</span>
                <span className="text-sm font-bold text-nexus-text">{region.name}</span>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-nexus-text-dim">GDP Growth</span>
                  <span className={`text-sm font-bold font-mono ${region.gdp >= 2 ? 'text-nexus-up' : region.gdp >= 1 ? 'text-yellow-400' : 'text-nexus-down'}`}>
                    {region.gdp > 0 ? '+' : ''}{region.gdp}%
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-nexus-text-dim">Inflation</span>
                  <span className={`text-sm font-bold font-mono ${region.inflation <= 2.5 ? 'text-nexus-up' : region.inflation <= 4 ? 'text-yellow-400' : 'text-nexus-down'}`}>
                    {region.inflation}%
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-nexus-text-dim">CB Rate</span>
                  <span className="text-sm font-bold font-mono text-nexus-primary">
                    {region.cbRate}%
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Section 2: Central Bank Rates Table ── */}
      <section>
        <h2 className="text-sm font-semibold text-nexus-text-muted uppercase tracking-widest mb-3">
          Central Bank Rates
        </h2>
        <div className="nexus-card p-5">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-nexus-border">
                  {['Bank', 'Country', 'Rate', 'Trend', 'Last Change'].map(h => (
                    <th key={h} className="text-left text-xs font-medium text-nexus-text-dim uppercase tracking-wide pb-3 pr-6">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CENTRAL_BANKS.map((bank, i) => (
                  <motion.tr
                    key={bank.name}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.06 }}
                    className="border-b border-nexus-border/50 hover:bg-nexus-border/20 transition-colors"
                  >
                    <td className="py-3 pr-6">
                      <span className="text-sm font-bold text-nexus-primary">{bank.name}</span>
                    </td>
                    <td className="py-3 pr-6 text-sm text-nexus-text-muted">{bank.country}</td>
                    <td className="py-3 pr-6 text-sm font-bold font-mono text-nexus-text">{bank.rate.toFixed(2)}%</td>
                    <td className="py-3 pr-6">
                      <div className="flex items-center gap-1.5">
                        <TrendIcon trend={bank.trend} />
                        <span className={`text-xs capitalize ${
                          bank.trend === 'up' ? 'text-nexus-up' :
                          bank.trend === 'down' ? 'text-nexus-down' :
                          'text-nexus-text-dim'
                        }`}>
                          {bank.trend}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 text-sm text-nexus-text-dim">{bank.lastChange}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ── Section 3 + 7: Global Indices Chart & Yield Curve ── */}
      <div className="grid grid-cols-3 gap-6">
        {/* Global Indices */}
        <div className="col-span-2 nexus-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-nexus-text">Global Indices – YTD Performance</h2>
              <p className="text-xs text-nexus-text-dim mt-0.5">Indexed to 100 at Jan 1</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(INDEX_COLORS).map(([key, color]) => (
                <button
                  key={key}
                  onClick={() => setActiveIndex(prev => prev === key ? null : key)}
                  className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-lg border transition-all ${
                    activeIndex === null || activeIndex === key
                      ? 'border-nexus-border-light opacity-100'
                      : 'border-nexus-border opacity-40'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: color }} />
                  {key}
                </button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={GLOBAL_INDICES_DATA} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" />
              <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={{ background: '#0f1923', border: '1px solid #1e2d45', borderRadius: 8, fontSize: 12 }}
                labelStyle={{ color: '#94a3b8' }}
              />
              {Object.entries(INDEX_COLORS).map(([key, color]) => (
                <Line
                  key={key}
                  type="monotone"
                  dataKey={key}
                  stroke={color}
                  strokeWidth={activeIndex === null || activeIndex === key ? 2 : 1}
                  dot={false}
                  strokeOpacity={activeIndex === null || activeIndex === key ? 1 : 0.3}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Yield Curve */}
        <div className="nexus-card p-5">
          <div className="mb-4">
            <h2 className="text-base font-bold text-nexus-text">US Treasury Yield Curve</h2>
            <p className="text-xs text-nexus-text-dim mt-0.5">Inverted short-end signal</p>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={YIELD_CURVE_DATA} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" />
              <XAxis dataKey="maturity" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis
                tick={{ fill: '#64748b', fontSize: 11 }}
                domain={[3.8, 5.6]}
                tickFormatter={(v: number) => `${v}%`}
              />
              <Tooltip
                contentStyle={{ background: '#0f1923', border: '1px solid #1e2d45', borderRadius: 8, fontSize: 12 }}
                formatter={(value: number) => [`${value}%`, 'Yield']}
              />
              <Line
                type="monotone"
                dataKey="yield"
                stroke="#00d4ff"
                strokeWidth={2.5}
                dot={{ fill: '#00d4ff', r: 4, strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
          <div className="mt-3 flex items-center gap-2 p-2 rounded-lg bg-nexus-down/10 border border-nexus-down/20">
            <TrendingDown className="w-3.5 h-3.5 text-nexus-down flex-shrink-0" />
            <span className="text-xs text-nexus-down">Yield curve inversion: 2Y-10Y spread –37bps. Recession signal active.</span>
          </div>
        </div>
      </div>

      {/* ── Section 4: Commodity Prices ── */}
      <section>
        <h2 className="text-sm font-semibold text-nexus-text-muted uppercase tracking-widest mb-3">
          Commodity Prices
        </h2>
        <div className="grid grid-cols-5 gap-4">
          {COMMODITIES.map((c, i) => (
            <motion.div
              key={c.name}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.07 }}
              className="nexus-card p-4 hover:border-nexus-border-light transition-all"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-2xl">{c.icon}</span>
                <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                  c.change24h >= 0 ? 'bg-nexus-up/10 text-nexus-up' : 'bg-nexus-down/10 text-nexus-down'
                }`}>
                  {c.change24h >= 0 ? '+' : ''}{c.change24h}%
                </span>
              </div>
              <p className="text-xs text-nexus-text-dim">{c.name}</p>
              <p className="text-lg font-bold font-mono text-nexus-text mt-0.5">
                {c.name === 'Wheat' ? `$${c.price.toFixed(0)}` : `$${c.price.toFixed(2)}`}
              </p>
              <p className="text-[10px] text-nexus-text-dim mt-0.5">{c.unit}</p>
              <div className={`flex items-center gap-1 mt-2 text-xs ${c.change24h >= 0 ? 'text-nexus-up' : 'text-nexus-down'}`}>
                {c.change24h >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                <span>24h</span>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Section 5 + 6: Macro Calendar & Currency Heatmap ── */}
      <div className="grid grid-cols-3 gap-6">
        {/* Macro Calendar */}
        <div className="col-span-2 nexus-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-4 h-4 text-nexus-primary" />
            <h2 className="text-base font-bold text-nexus-text">Macro Economic Calendar</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-nexus-border">
                  {['Date', 'Event', 'Country', 'Expected', 'Previous', 'Importance'].map(h => (
                    <th key={h} className="text-left text-xs font-medium text-nexus-text-dim uppercase tracking-wide pb-3 pr-4">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {MACRO_EVENTS.map((evt, i) => (
                  <tr
                    key={i}
                    className="border-b border-nexus-border/50 hover:bg-nexus-border/20 transition-colors"
                  >
                    <td className="py-2.5 pr-4 text-xs font-mono text-nexus-text-muted whitespace-nowrap">{evt.date}</td>
                    <td className="py-2.5 pr-4 text-sm text-nexus-text font-medium">{evt.event}</td>
                    <td className="py-2.5 pr-4 text-sm text-nexus-text-muted whitespace-nowrap">{evt.country}</td>
                    <td className="py-2.5 pr-4 text-sm font-mono font-bold text-nexus-primary">{evt.expected}</td>
                    <td className="py-2.5 pr-4 text-sm font-mono text-nexus-text-dim">{evt.previous}</td>
                    <td className="py-2.5">
                      <ImportanceBadge level={evt.importance} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Currency Heatmap */}
        <div className="nexus-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <DollarSign className="w-4 h-4 text-nexus-primary" />
            <h2 className="text-base font-bold text-nexus-text">Currency vs USD</h2>
          </div>
          <p className="text-xs text-nexus-text-dim mb-4">24h change • Major & EM pairs</p>
          <div className="grid grid-cols-2 gap-2">
            {CURRENCY_PAIRS.map((cp) => (
              <div
                key={cp.pair}
                className={`rounded-lg p-3 flex items-center justify-between transition-all hover:opacity-90 ${getCurrencyColor(cp.change)}`}
              >
                <span className="text-xs font-bold">{cp.pair}</span>
                <span className="text-xs font-mono font-bold">
                  {cp.change >= 0 ? '+' : ''}{cp.change.toFixed(2)}%
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-nexus-text-dim">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm bg-nexus-down/40" />
              <span>Weak vs USD</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm bg-nexus-up/40" />
              <span>Strong vs USD</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

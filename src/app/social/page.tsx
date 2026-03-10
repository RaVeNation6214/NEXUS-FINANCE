'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LineChart, Line, ResponsiveContainer, Tooltip,
} from 'recharts';
import {
  Users, Heart, MessageCircle, Copy, TrendingUp, Trophy,
  Star, UserPlus, Pause, Play, BarChart2, ChevronRight,
} from 'lucide-react';
import { formatCurrency, formatPercent } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

type Period = 'Weekly' | 'Monthly' | 'All-time';

interface Trader {
  rank: number;
  initials: string;
  username: string;
  returns: number;
  winRate: number;
  followers: number;
  color: string;
}

interface Strategy {
  id: number;
  creator: string;
  creatorInitials: string;
  name: string;
  description: string;
  winRate: number;
  avgReturn: number;
  subscribers: number;
  tier: 'Free' | 'Pro';
  sparkData: { v: number }[];
}

interface FeedPost {
  id: number;
  initials: string;
  username: string;
  timestamp: string;
  content: string;
  likes: number;
  comments: number;
  color: string;
  liked: boolean;
}

interface CopiedTrader {
  id: number;
  initials: string;
  username: string;
  allocation: number;
  pnlToday: number;
  activeTrades: number;
  paused: boolean;
  color: string;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const AVATAR_COLORS = [
  'bg-nexus-primary/20 text-nexus-primary',
  'bg-nexus-secondary/20 text-nexus-secondary',
  'bg-nexus-up/20 text-nexus-up',
  'bg-yellow-500/20 text-yellow-400',
  'bg-pink-500/20 text-pink-400',
  'bg-orange-500/20 text-orange-400',
];

const LEADERBOARD_DATA: Record<Period, Trader[]> = {
  Weekly: [
    { rank: 1, initials: 'AK', username: 'alpha_king',    returns: 14.8,  winRate: 78, followers: 12400, color: AVATAR_COLORS[0] },
    { rank: 2, initials: 'QT', username: 'quant_tiger',   returns: 11.2,  winRate: 71, followers: 9800,  color: AVATAR_COLORS[1] },
    { rank: 3, initials: 'NX', username: 'nexus_blade',   returns: 9.6,   winRate: 68, followers: 7200,  color: AVATAR_COLORS[2] },
    { rank: 4, initials: 'DF', username: 'delta_force',   returns: 8.1,   winRate: 65, followers: 5500,  color: AVATAR_COLORS[3] },
    { rank: 5, initials: 'CR', username: 'cypher_rx',     returns: 7.4,   winRate: 62, followers: 4100,  color: AVATAR_COLORS[4] },
    { rank: 6, initials: 'MV', username: 'macro_visionary',returns: 6.9,  winRate: 59, followers: 3700,  color: AVATAR_COLORS[5] },
    { rank: 7, initials: 'ST', username: 'stonk_titan',   returns: 6.1,   winRate: 57, followers: 2900,  color: AVATAR_COLORS[0] },
    { rank: 8, initials: 'FX', username: 'fx_oracle',     returns: 5.7,   winRate: 55, followers: 2400,  color: AVATAR_COLORS[1] },
    { rank: 9, initials: 'ZE', username: 'zen_edge',      returns: 4.9,   winRate: 53, followers: 1800,  color: AVATAR_COLORS[2] },
    { rank: 10,initials: 'BP', username: 'bull_prophet',  returns: 4.2,   winRate: 51, followers: 1400,  color: AVATAR_COLORS[3] },
  ],
  Monthly: [
    { rank: 1, initials: 'QT', username: 'quant_tiger',   returns: 38.4,  winRate: 73, followers: 9800,  color: AVATAR_COLORS[1] },
    { rank: 2, initials: 'AK', username: 'alpha_king',    returns: 34.2,  winRate: 76, followers: 12400, color: AVATAR_COLORS[0] },
    { rank: 3, initials: 'MV', username: 'macro_visionary',returns: 29.1, winRate: 61, followers: 3700,  color: AVATAR_COLORS[5] },
    { rank: 4, initials: 'NX', username: 'nexus_blade',   returns: 24.8,  winRate: 66, followers: 7200,  color: AVATAR_COLORS[2] },
    { rank: 5, initials: 'ZE', username: 'zen_edge',      returns: 22.3,  winRate: 58, followers: 1800,  color: AVATAR_COLORS[2] },
    { rank: 6, initials: 'DF', username: 'delta_force',   returns: 19.6,  winRate: 64, followers: 5500,  color: AVATAR_COLORS[3] },
    { rank: 7, initials: 'CR', username: 'cypher_rx',     returns: 17.4,  winRate: 60, followers: 4100,  color: AVATAR_COLORS[4] },
    { rank: 8, initials: 'BP', username: 'bull_prophet',  returns: 15.9,  winRate: 54, followers: 1400,  color: AVATAR_COLORS[3] },
    { rank: 9, initials: 'FX', username: 'fx_oracle',     returns: 13.2,  winRate: 56, followers: 2400,  color: AVATAR_COLORS[1] },
    { rank: 10,initials: 'ST', username: 'stonk_titan',   returns: 11.8,  winRate: 55, followers: 2900,  color: AVATAR_COLORS[0] },
  ],
  'All-time': [
    { rank: 1, initials: 'AK', username: 'alpha_king',    returns: 412.0, winRate: 77, followers: 12400, color: AVATAR_COLORS[0] },
    { rank: 2, initials: 'QT', username: 'quant_tiger',   returns: 387.5, winRate: 72, followers: 9800,  color: AVATAR_COLORS[1] },
    { rank: 3, initials: 'FX', username: 'fx_oracle',     returns: 341.2, winRate: 68, followers: 2400,  color: AVATAR_COLORS[1] },
    { rank: 4, initials: 'NX', username: 'nexus_blade',   returns: 298.8, winRate: 65, followers: 7200,  color: AVATAR_COLORS[2] },
    { rank: 5, initials: 'DF', username: 'delta_force',   returns: 254.3, winRate: 63, followers: 5500,  color: AVATAR_COLORS[3] },
    { rank: 6, initials: 'MV', username: 'macro_visionary',returns: 228.6,winRate: 60, followers: 3700,  color: AVATAR_COLORS[5] },
    { rank: 7, initials: 'CR', username: 'cypher_rx',     returns: 194.1, winRate: 58, followers: 4100,  color: AVATAR_COLORS[4] },
    { rank: 8, initials: 'ST', username: 'stonk_titan',   returns: 167.9, winRate: 56, followers: 2900,  color: AVATAR_COLORS[0] },
    { rank: 9, initials: 'ZE', username: 'zen_edge',      returns: 143.5, winRate: 54, followers: 1800,  color: AVATAR_COLORS[2] },
    { rank: 10,initials: 'BP', username: 'bull_prophet',  returns: 118.2, winRate: 52, followers: 1400,  color: AVATAR_COLORS[3] },
  ],
};

function makeSpark(base: number, points = 12): { v: number }[] {
  let v = base;
  return Array.from({ length: points }, () => {
    v += (Math.random() - 0.46) * 2;
    return { v: +v.toFixed(2) };
  });
}

const STRATEGIES: Strategy[] = [
  {
    id: 1, creator: 'alpha_king', creatorInitials: 'AK',
    name: 'Momentum Surfer', tier: 'Free',
    description: 'Rides high-momentum breakouts on large-cap tech. Tight stops, fast exits.',
    winRate: 72, avgReturn: 3.4, subscribers: 4820,
    sparkData: makeSpark(100),
  },
  {
    id: 2, creator: 'quant_tiger', creatorInitials: 'QT',
    name: 'Statistical Arb', tier: 'Pro',
    description: 'Pairs-trading strategy targeting mean-reversion in correlated assets.',
    winRate: 68, avgReturn: 2.1, subscribers: 2310,
    sparkData: makeSpark(100),
  },
  {
    id: 3, creator: 'nexus_blade', creatorInitials: 'NX',
    name: 'Breakout Hunter', tier: 'Free',
    description: 'Scans for consolidation patterns and enters on confirmed volume breakouts.',
    winRate: 65, avgReturn: 2.8, subscribers: 3410,
    sparkData: makeSpark(100),
  },
  {
    id: 4, creator: 'macro_visionary', creatorInitials: 'MV',
    name: 'Macro Hedge', tier: 'Pro',
    description: 'Positions around central bank decisions and macro data surprises.',
    winRate: 61, avgReturn: 4.2, subscribers: 1780,
    sparkData: makeSpark(100),
  },
  {
    id: 5, creator: 'fx_oracle', creatorInitials: 'FX',
    name: 'Carry Flow', tier: 'Free',
    description: 'Exploits interest rate differentials in currency pairs with carry trades.',
    winRate: 58, avgReturn: 1.8, subscribers: 2940,
    sparkData: makeSpark(100),
  },
  {
    id: 6, creator: 'cypher_rx', creatorInitials: 'CR',
    name: 'Volatility Harvest', tier: 'Pro',
    description: 'Sells options premium during low-vol regimes, hedged with tail risk.',
    winRate: 76, avgReturn: 1.4, subscribers: 1620,
    sparkData: makeSpark(100),
  },
];

const FEED_POSTS: FeedPost[] = [
  {
    id: 1, initials: 'AK', username: 'alpha_king', timestamp: '2m ago', color: AVATAR_COLORS[0],
    content: 'NVDA breaking out of the 5-week consolidation. Entered long $880 target $960. Volume confirming. 🚀',
    likes: 284, comments: 47, liked: false,
  },
  {
    id: 2, initials: 'QT', username: 'quant_tiger', timestamp: '18m ago', color: AVATAR_COLORS[1],
    content: 'Fed minutes showed more hawkish tone than expected. Positioning for USD strength — short EUR/USD at 1.0820, stop 1.0870.',
    likes: 193, comments: 32, liked: true,
  },
  {
    id: 3, initials: 'MV', username: 'macro_visionary', timestamp: '1h ago', color: AVATAR_COLORS[5],
    content: 'Yield curve inversion deepening. Historical data says equity vol spike within 3–6 months. Buying VIX calls as hedge.',
    likes: 447, comments: 88, liked: false,
  },
  {
    id: 4, initials: 'NX', username: 'nexus_blade', timestamp: '2h ago', color: AVATAR_COLORS[2],
    content: 'BTC weekly close above $67k confirms structure. Watching $72k as next major resistance. Altseason imminent if BTC.D dips below 52%.',
    likes: 612, comments: 104, liked: false,
  },
  {
    id: 5, initials: 'CR', username: 'cypher_rx', timestamp: '4h ago', color: AVATAR_COLORS[4],
    content: 'Closed my SPY iron condor for +$840. IV rank was 74 at entry, crushed to 38 in 8 days. Theta grinding beautifully.',
    likes: 328, comments: 56, liked: true,
  },
];

const COPIED_TRADERS: CopiedTrader[] = [
  { id: 1, initials: 'AK', username: 'alpha_king',    allocation: 40, pnlToday: +482.50, activeTrades: 3, paused: false, color: AVATAR_COLORS[0] },
  { id: 2, initials: 'QT', username: 'quant_tiger',   allocation: 30, pnlToday: +214.80, activeTrades: 5, paused: false, color: AVATAR_COLORS[1] },
  { id: 3, initials: 'NX', username: 'nexus_blade',   allocation: 20, pnlToday: -87.30,  activeTrades: 2, paused: true,  color: AVATAR_COLORS[2] },
  { id: 4, initials: 'MV', username: 'macro_visionary',allocation: 10, pnlToday: +128.40, activeTrades: 1, paused: false, color: AVATAR_COLORS[5] },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) return <span className="text-sm font-black text-yellow-400">🥇</span>;
  if (rank === 2) return <span className="text-sm font-black text-slate-400">🥈</span>;
  if (rank === 3) return <span className="text-sm font-black text-orange-400">🥉</span>;
  return (
    <span className="w-6 h-6 flex items-center justify-center text-xs font-bold text-nexus-text-dim">
      {rank}
    </span>
  );
}

function Sparkline({ data }: { data: { v: number }[] }) {
  const min = Math.min(...data.map(d => d.v));
  const max = Math.max(...data.map(d => d.v));
  const isUp = data[data.length - 1].v >= data[0].v;
  return (
    <ResponsiveContainer width="100%" height={48}>
      <LineChart data={data} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
        <Line
          type="monotone"
          dataKey="v"
          stroke={isUp ? '#00ff88' : '#ff3366'}
          strokeWidth={1.5}
          dot={false}
        />
        <Tooltip
          contentStyle={{ background: '#0f1923', border: '1px solid #1e2d45', borderRadius: 6, fontSize: 11 }}
          formatter={(v: number) => [`${v.toFixed(2)}`, 'Value']}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function SocialPage() {
  const [period, setPeriod] = useState<Period>('Weekly');
  const [feedPosts, setFeedPosts] = useState<FeedPost[]>(FEED_POSTS);
  const [copiedTraders, setCopiedTraders] = useState<CopiedTrader[]>(COPIED_TRADERS);
  const [followedStrategies, setFollowedStrategies] = useState<Set<number>>(new Set());

  const periods: Period[] = ['Weekly', 'Monthly', 'All-time'];
  const traders = LEADERBOARD_DATA[period];

  function toggleLike(id: number) {
    setFeedPosts(prev =>
      prev.map(p => p.id === id ? { ...p, liked: !p.liked, likes: p.likes + (p.liked ? -1 : 1) } : p)
    );
  }

  function togglePause(id: number) {
    setCopiedTraders(prev =>
      prev.map(t => t.id === id ? { ...t, paused: !t.paused } : t)
    );
  }

  function toggleStrategy(id: number) {
    setFollowedStrategies(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  const myTotalPnl = copiedTraders.reduce((s, t) => s + t.pnlToday, 0);

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3"
      >
        <div className="w-10 h-10 rounded-xl bg-nexus-secondary/10 border border-nexus-secondary/20 flex items-center justify-center">
          <Users className="w-5 h-5 text-nexus-secondary" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-nexus-text">Social Trading</h1>
          <p className="text-xs text-nexus-text-dim mt-0.5">Follow top traders, copy strategies, and share ideas</p>
        </div>
      </motion.div>

      {/* ── My Statistics Banner ── */}
      <section>
        <div className="nexus-card p-5">
          <h2 className="text-sm font-semibold text-nexus-text-muted uppercase tracking-widest mb-4">
            My Statistics
          </h2>
          <div className="grid grid-cols-5 gap-4">
            {[
              { label: 'Global Rank',       value: '#47',     sub: 'This week',           color: 'text-yellow-400' },
              { label: 'Monthly Return',    value: '+18.4%',  sub: 'vs SPY +3.2%',        color: 'text-nexus-up'   },
              { label: 'Win Rate',          value: '68%',     sub: '142 trades',           color: 'text-nexus-primary' },
              { label: 'Followers',         value: '1,240',   sub: '+82 this week',        color: 'text-nexus-secondary' },
              { label: 'Strategies Shared', value: '3',       sub: '2 Free · 1 Pro',       color: 'text-nexus-text' },
            ].map(stat => (
              <div key={stat.label} className="text-center">
                <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                <p className="text-xs font-medium text-nexus-text mt-0.5">{stat.label}</p>
                <p className="text-[10px] text-nexus-text-dim mt-0.5">{stat.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Main Grid: Leaderboard + Social Feed ── */}
      <div className="grid grid-cols-3 gap-6">
        {/* Leaderboard */}
        <div className="col-span-2 nexus-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-yellow-400" />
              <h2 className="text-base font-bold text-nexus-text">Leaderboard</h2>
            </div>
            <div className="flex gap-1">
              {periods.map(p => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`text-xs px-3 py-1.5 rounded-lg transition-all ${
                    period === p
                      ? 'bg-nexus-secondary/20 text-nexus-secondary border border-nexus-secondary/30'
                      : 'text-nexus-text-dim hover:text-nexus-text'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-nexus-border">
                  {['#', 'Trader', 'Return', 'Win Rate', 'Followers', ''].map(h => (
                    <th key={h} className="text-left text-xs font-medium text-nexus-text-dim uppercase tracking-wide pb-3 pr-4">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <AnimatePresence mode="wait">
                  {traders.map((trader, i) => (
                    <motion.tr
                      key={`${period}-${trader.rank}`}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="border-b border-nexus-border/50 hover:bg-nexus-border/20 transition-colors"
                    >
                      <td className="py-3 pr-4">
                        <RankBadge rank={trader.rank} />
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${trader.color}`}>
                            {trader.initials}
                          </div>
                          <span className="text-sm font-medium text-nexus-text">@{trader.username}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <span className="text-sm font-bold font-mono text-nexus-up">
                          +{trader.returns.toFixed(1)}%
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-nexus-border rounded-full overflow-hidden">
                            <div
                              className="h-full bg-nexus-primary rounded-full"
                              style={{ width: `${trader.winRate}%` }}
                            />
                          </div>
                          <span className="text-xs text-nexus-text-muted">{trader.winRate}%</span>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-sm text-nexus-text-muted font-mono">
                        {trader.followers.toLocaleString()}
                      </td>
                      <td className="py-3">
                        <button className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-nexus-secondary/10 text-nexus-secondary border border-nexus-secondary/20 hover:bg-nexus-secondary/20 transition-all">
                          <Copy className="w-3 h-3" />
                          Copy
                        </button>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </div>

        {/* Social Feed */}
        <div className="nexus-card p-5 flex flex-col gap-1 overflow-y-auto max-h-[600px]">
          <h2 className="text-base font-bold text-nexus-text mb-3">Social Feed</h2>
          <div className="space-y-4">
            {feedPosts.map((post) => (
              <div key={post.id} className="border-b border-nexus-border/50 pb-4 last:border-0 last:pb-0">
                <div className="flex items-start gap-2.5">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${post.color}`}>
                    {post.initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-nexus-text">@{post.username}</span>
                      <span className="text-[10px] text-nexus-text-dim whitespace-nowrap">{post.timestamp}</span>
                    </div>
                    <p className="text-xs text-nexus-text-muted mt-1.5 leading-relaxed">{post.content}</p>
                    <div className="flex items-center gap-4 mt-2.5">
                      <button
                        onClick={() => toggleLike(post.id)}
                        className={`flex items-center gap-1 text-xs transition-colors ${
                          post.liked ? 'text-nexus-down' : 'text-nexus-text-dim hover:text-nexus-down'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${post.liked ? 'fill-nexus-down' : ''}`} />
                        {post.likes}
                      </button>
                      <button className="flex items-center gap-1 text-xs text-nexus-text-dim hover:text-nexus-primary transition-colors">
                        <MessageCircle className="w-3.5 h-3.5" />
                        {post.comments}
                      </button>
                      <button className="flex items-center gap-1 text-xs text-nexus-text-dim hover:text-nexus-up transition-colors ml-auto">
                        <UserPlus className="w-3.5 h-3.5" />
                        Follow
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Strategy Marketplace ── */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Star className="w-4 h-4 text-yellow-400" />
          <h2 className="text-base font-bold text-nexus-text">Strategy Marketplace</h2>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {STRATEGIES.map((strat, i) => {
            const isFollowed = followedStrategies.has(strat.id);
            const sparkIsUp = strat.sparkData[strat.sparkData.length - 1].v >= strat.sparkData[0].v;
            return (
              <motion.div
                key={strat.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
                className="nexus-card p-5 hover:border-nexus-border-light transition-all flex flex-col gap-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-nexus-text">{strat.name}</h3>
                    <p className="text-xs text-nexus-text-dim mt-0.5">by @{strat.creator}</p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${
                    strat.tier === 'Free'
                      ? 'bg-nexus-up/10 text-nexus-up border border-nexus-up/20'
                      : 'bg-nexus-secondary/20 text-nexus-secondary border border-nexus-secondary/30'
                  }`}>
                    {strat.tier}
                  </span>
                </div>
                <p className="text-xs text-nexus-text-muted leading-relaxed">{strat.description}</p>
                <div className="h-12">
                  <Sparkline data={strat.sparkData} />
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-sm font-bold text-nexus-up">{strat.winRate}%</p>
                    <p className="text-[10px] text-nexus-text-dim">Win Rate</p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-nexus-primary">+{strat.avgReturn}%</p>
                    <p className="text-[10px] text-nexus-text-dim">Avg Return</p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-nexus-text">{strat.subscribers.toLocaleString()}</p>
                    <p className="text-[10px] text-nexus-text-dim">Subscribers</p>
                  </div>
                </div>
                <button
                  onClick={() => toggleStrategy(strat.id)}
                  className={`w-full py-2 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                    isFollowed
                      ? 'bg-nexus-up/10 text-nexus-up border border-nexus-up/20 hover:bg-nexus-up/20'
                      : 'bg-nexus-secondary/20 text-nexus-secondary border border-nexus-secondary/30 hover:bg-nexus-secondary/30'
                  }`}
                >
                  {isFollowed ? (
                    <><Copy className="w-3.5 h-3.5" /> Copied</>
                  ) : (
                    <><Copy className="w-3.5 h-3.5" /> Copy Strategy</>
                  )}
                </button>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ── Copy Trading Panel ── */}
      <section>
        <div className="nexus-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-nexus-primary" />
              <h2 className="text-base font-bold text-nexus-text">Copy Trading Panel</h2>
            </div>
            <div className={`text-sm font-bold font-mono ${myTotalPnl >= 0 ? 'text-nexus-up' : 'text-nexus-down'}`}>
              Today: {myTotalPnl >= 0 ? '+' : ''}{formatCurrency(myTotalPnl)}
            </div>
          </div>
          <div className="grid grid-cols-4 gap-4">
            {copiedTraders.map((trader) => (
              <div
                key={trader.id}
                className={`nexus-card p-4 transition-all ${trader.paused ? 'opacity-60' : ''}`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${trader.color}`}>
                      {trader.initials}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-nexus-text">@{trader.username}</p>
                      <p className="text-[10px] text-nexus-text-dim">{trader.allocation}% allocation</p>
                    </div>
                  </div>
                  <button
                    onClick={() => togglePause(trader.id)}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${
                      trader.paused
                        ? 'bg-nexus-up/10 text-nexus-up hover:bg-nexus-up/20'
                        : 'bg-nexus-down/10 text-nexus-down hover:bg-nexus-down/20'
                    }`}
                    title={trader.paused ? 'Resume' : 'Pause'}
                  >
                    {trader.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-[10px] text-nexus-text-dim">Today's P&L</span>
                    <span className={`text-xs font-bold font-mono ${trader.pnlToday >= 0 ? 'text-nexus-up' : 'text-nexus-down'}`}>
                      {trader.pnlToday >= 0 ? '+' : ''}{formatCurrency(trader.pnlToday)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[10px] text-nexus-text-dim">Live Trades</span>
                    <span className="text-xs text-nexus-text font-mono">{trader.activeTrades}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[10px] text-nexus-text-dim">Status</span>
                    <span className={`flex items-center gap-1 text-[10px] font-semibold ${trader.paused ? 'text-nexus-text-dim' : 'text-nexus-up'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${trader.paused ? 'bg-nexus-text-dim' : 'bg-nexus-up animate-pulse'}`} />
                      {trader.paused ? 'Paused' : 'Active'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

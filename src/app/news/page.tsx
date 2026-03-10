'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Newspaper, TrendingUp, TrendingDown, Bot, RefreshCw, ExternalLink, Clock, Tag, Zap, Filter } from 'lucide-react';
import { cn, formatDateTime } from '@/lib/utils';

const NEWS_ITEMS = [
  {
    id: '1', title: 'Fed Signals Rate Cuts Could Come Later Than Expected as Inflation Stays Sticky',
    summary: 'Federal Reserve officials indicated that interest rate cuts may be delayed further into the year as inflation data continues to show persistence above the 2% target. Markets initially reacted negatively but recovered intraday.',
    source: 'Reuters', time: new Date(Date.now() - 25 * 60000), category: 'macro', sentiment: -1,
    tags: ['Federal Reserve', 'Interest Rates', 'Inflation'], impact: 'high',
    tickers: ['SPY', 'TLT', 'GLD'],
  },
  {
    id: '2', title: 'NVIDIA Reports Record Q4 Revenue of $22.1B, Beats Estimates by 8%',
    summary: 'NVIDIA Corporation reported its strongest quarterly results in company history, driven by explosive demand for its H100 and upcoming Blackwell GPU architectures in AI data centers. Guidance also came in well above analyst expectations.',
    source: 'Bloomberg', time: new Date(Date.now() - 2 * 3600000), category: 'earnings', sentiment: 1,
    tags: ['Earnings', 'AI', 'Semiconductors'], impact: 'high',
    tickers: ['NVDA', 'AMD', 'INTC'],
  },
  {
    id: '3', title: 'Bitcoin Approaches $70,000 Resistance — Technical Analysis Points to Breakout',
    summary: 'Bitcoin (BTC) is consolidating just below the critical $70,000 psychological level. On-chain data shows increasing accumulation by long-term holders, while the RSI sits at 68 on the weekly chart.',
    source: 'CoinDesk', time: new Date(Date.now() - 4 * 3600000), category: 'crypto', sentiment: 1,
    tags: ['Bitcoin', 'Technical Analysis', 'Resistance'], impact: 'medium',
    tickers: ['BTC-USD', 'ETH-USD', 'COIN'],
  },
  {
    id: '4', title: 'Apple Plans Major AI Integration Across iOS 18 Product Line',
    summary: 'Apple Inc. is reportedly set to announce deep AI integrations across its ecosystem, partnering with multiple AI providers. Analysts expect this to drive a significant hardware upgrade supercycle starting in late 2024.',
    source: 'WSJ', time: new Date(Date.now() - 6 * 3600000), category: 'tech', sentiment: 1,
    tags: ['Apple', 'AI', 'Product Launch'], impact: 'high',
    tickers: ['AAPL', 'MSFT', 'GOOGL'],
  },
  {
    id: '5', title: 'Oil Falls 2% on OPEC+ Compliance Concerns and Rising US Inventories',
    summary: 'Crude oil futures declined as reports emerged of uneven compliance among OPEC+ members, combined with a larger-than-expected build in US crude inventories. Energy stocks fell broadly in sympathy.',
    source: 'Financial Times', time: new Date(Date.now() - 8 * 3600000), category: 'commodities', sentiment: -1,
    tags: ['Oil', 'OPEC', 'Energy'], impact: 'medium',
    tickers: ['CL=F', 'XOM', 'CVX'],
  },
  {
    id: '6', title: 'JPMorgan Raises S&P 500 Year-End Target to 5,600 Citing Strong Earnings Growth',
    summary: 'JPMorgan Chase & Co. analysts upgraded their S&P 500 year-end target, citing better-than-expected corporate earnings, resilient consumer spending, and improving manufacturing data as key drivers.',
    source: 'Bloomberg', time: new Date(Date.now() - 10 * 3600000), category: 'analysis', sentiment: 1,
    tags: ['S&P 500', 'Forecast', 'Strategy'], impact: 'medium',
    tickers: ['SPY', 'QQQ', 'JPM'],
  },
  {
    id: '7', title: 'Tesla Cuts Prices Again in Key Markets Amid Intensifying EV Competition',
    summary: 'Tesla reduced vehicle prices in North America and Europe for the third time this quarter, signaling continued pressure from rising competition from legacy automakers and Chinese EV manufacturers entering Western markets.',
    source: 'Reuters', time: new Date(Date.now() - 14 * 3600000), category: 'earnings', sentiment: -1,
    tags: ['Tesla', 'EV', 'Competition'], impact: 'medium',
    tickers: ['TSLA', 'GM', 'F'],
  },
  {
    id: '8', title: 'EUR/USD Breaks Below 1.08 Support on Dollar Strength and ECB Dovish Signals',
    summary: 'The Euro slipped below the key 1.08 support level against the US Dollar after ECB officials hinted at potential rate cuts earlier than previously guided. The DXY dollar index reached its highest level in six weeks.',
    source: 'Forex Factory', time: new Date(Date.now() - 18 * 3600000), category: 'forex', sentiment: -1,
    tags: ['EUR/USD', 'ECB', 'Dollar'], impact: 'medium',
    tickers: ['EUR/USD', 'DXY', 'UUP'],
  },
];

const CATEGORIES = ['All', 'Macro', 'Earnings', 'Crypto', 'Tech', 'Commodities', 'Forex', 'Analysis'];
const SENTIMENTS = ['All', 'Bullish', 'Bearish', 'Neutral'];

function NewsCard({ item, featured = false }: { item: typeof NEWS_ITEMS[0]; featured?: boolean }) {
  const getSentimentBadge = (s: number) =>
    s > 0 ? <span className="nexus-badge-up flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Bullish</span>
    : s < 0 ? <span className="nexus-badge-down flex items-center gap-1"><TrendingDown className="w-3 h-3" /> Bearish</span>
    : <span className="text-xs bg-nexus-border text-nexus-text-dim px-2 py-0.5 rounded-full">Neutral</span>;

  const getImpactColor = (i: string) =>
    i === 'high' ? 'bg-nexus-down/15 text-nexus-down border-nexus-down/20' :
    i === 'medium' ? 'bg-nexus-accent/15 text-nexus-accent border-nexus-accent/20' :
    'bg-nexus-border text-nexus-text-dim border-nexus-border';

  return (
    <motion.div
      whileHover={{ y: -2 }}
      className={cn('nexus-card p-5 cursor-pointer hover:border-nexus-border-light transition-all', featured ? 'border-nexus-primary/20 bg-gradient-to-br from-nexus-primary/5 to-nexus-card' : '')}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          {getSentimentBadge(item.sentiment)}
          <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wide', getImpactColor(item.impact))}>
            {item.impact} impact
          </span>
          <span className="text-xs bg-nexus-border text-nexus-text-dim px-2 py-0.5 rounded-full capitalize">{item.category}</span>
        </div>
        <div className="flex items-center gap-1 text-[11px] text-nexus-text-dim flex-shrink-0">
          <Clock className="w-3 h-3" />
          {new Date(item.time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>

      <h3 className={cn('font-bold text-nexus-text mb-2 leading-snug', featured ? 'text-base' : 'text-sm')}>{item.title}</h3>
      <p className="text-xs text-nexus-text-muted leading-relaxed mb-3">{item.summary}</p>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          {item.tickers.slice(0, 3).map(t => (
            <span key={t} className="text-[10px] bg-nexus-bg border border-nexus-border px-2 py-0.5 rounded-lg text-nexus-primary font-mono">{t}</span>
          ))}
        </div>
        <div className="flex items-center gap-1.5 text-xs text-nexus-text-dim">
          <span className="font-medium text-nexus-text">{item.source}</span>
          <ExternalLink className="w-3 h-3" />
        </div>
      </div>
    </motion.div>
  );
}

export default function NewsPage() {
  const [category, setCategory] = useState('All');
  const [sentiment, setSentiment] = useState('All');
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);

  const filtered = NEWS_ITEMS.filter(n => {
    const catOk = category === 'All' || n.category.toLowerCase() === category.toLowerCase();
    const sentOk = sentiment === 'All' ||
      (sentiment === 'Bullish' && n.sentiment > 0) ||
      (sentiment === 'Bearish' && n.sentiment < 0) ||
      (sentiment === 'Neutral' && n.sentiment === 0);
    return catOk && sentOk;
  });

  const generateAISummary = async () => {
    setLoadingAI(true);
    try {
      const prompt = `Summarize today's top financial news in 3-4 bullet points. Focus on market-moving events:\n\n${filtered.slice(0, 5).map(n => `- ${n.title}: ${n.summary}`).join('\n')}`;
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: prompt }] }),
      });
      const data = await res.json();
      setAiSummary(data.content);
    } catch {
      setAiSummary('Unable to generate summary. Please check your Gemini API key.');
    } finally {
      setLoadingAI(false);
    }
  };

  const bullish = NEWS_ITEMS.filter(n => n.sentiment > 0).length;
  const bearish = NEWS_ITEMS.filter(n => n.sentiment < 0).length;

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-nexus-text">Market News</h1>
          <p className="text-sm text-nexus-text-dim mt-1">{NEWS_ITEMS.length} stories today · Updated just now</p>
        </div>
        <button onClick={generateAISummary} disabled={loadingAI}
          className="flex items-center gap-2 px-4 py-2 bg-nexus-secondary/15 text-nexus-secondary border border-nexus-secondary/30 rounded-xl text-sm font-medium hover:bg-nexus-secondary/25 transition-all disabled:opacity-60">
          {loadingAI ? <><span className="w-4 h-4 border-2 border-nexus-secondary/30 border-t-nexus-secondary rounded-full animate-spin" />Generating...</>
          : <><Bot className="w-4 h-4" /> AI Summary</>}
        </button>
      </div>

      {/* Sentiment bar */}
      <div className="nexus-card p-4">
        <div className="flex items-center justify-between mb-2 text-xs text-nexus-text-muted">
          <span>Market Sentiment Today</span>
          <span>{bullish} bullish · {bearish} bearish · {NEWS_ITEMS.length - bullish - bearish} neutral</span>
        </div>
        <div className="flex rounded-full overflow-hidden h-3">
          <div className="bg-nexus-up h-full transition-all" style={{ width: `${(bullish / NEWS_ITEMS.length) * 100}%` }} />
          <div className="bg-nexus-border h-full transition-all" style={{ width: `${((NEWS_ITEMS.length - bullish - bearish) / NEWS_ITEMS.length) * 100}%` }} />
          <div className="bg-nexus-down h-full transition-all" style={{ width: `${(bearish / NEWS_ITEMS.length) * 100}%` }} />
        </div>
        <div className="flex justify-between mt-1 text-[10px] text-nexus-text-dim">
          <span className="text-nexus-up">{((bullish / NEWS_ITEMS.length) * 100).toFixed(0)}% Bullish</span>
          <span className="text-nexus-down">{((bearish / NEWS_ITEMS.length) * 100).toFixed(0)}% Bearish</span>
        </div>
      </div>

      {/* AI Summary */}
      {aiSummary && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="nexus-card p-5 border-nexus-secondary/20 bg-nexus-secondary/5">
          <div className="flex items-center gap-2 mb-3">
            <Zap className="w-4 h-4 text-nexus-secondary" />
            <span className="text-sm font-bold text-nexus-text">AI News Summary</span>
            <span className="text-[10px] bg-nexus-secondary/20 text-nexus-secondary px-2 py-0.5 rounded-full">Powered by Gemini</span>
          </div>
          <div className="text-sm text-nexus-text-muted leading-relaxed whitespace-pre-wrap">{aiSummary}</div>
        </motion.div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="flex gap-1 flex-wrap">
          {CATEGORIES.map(c => (
            <button key={c} onClick={() => setCategory(c)}
              className={cn('text-xs px-3 py-1.5 rounded-xl transition-all border', category === c ? 'bg-nexus-primary/15 text-nexus-primary border-nexus-primary/30' : 'text-nexus-text-dim hover:text-nexus-text bg-nexus-card border-nexus-border')}>
              {c}
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          {SENTIMENTS.map(s => (
            <button key={s} onClick={() => setSentiment(s)}
              className={cn('text-xs px-3 py-1.5 rounded-xl transition-all border', sentiment === s ? 'bg-nexus-primary/15 text-nexus-primary border-nexus-primary/30' : 'text-nexus-text-dim hover:text-nexus-text bg-nexus-card border-nexus-border')}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Featured + grid */}
      <div className="space-y-4">
        {filtered[0] && <NewsCard item={filtered[0]} featured />}
        <div className="grid grid-cols-2 gap-4">
          {filtered.slice(1).map((item, i) => (
            <motion.div key={item.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
              <NewsCard item={item} />
            </motion.div>
          ))}
        </div>
        {filtered.length === 0 && (
          <div className="text-center py-12 text-nexus-text-dim">
            <Newspaper className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p>No news matching your filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}

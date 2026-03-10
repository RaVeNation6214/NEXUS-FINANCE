/**
 * Unified Market Data Service
 * Wraps CoinGecko + Yahoo Finance + Alpha Vantage + FRED + MarketAux
 * Falls back gracefully when API keys are not set.
 */

// ── Types ─────────────────────────────────────────────────────────────────────

export interface Quote {
  symbol: string;
  price: number;
  change: number;
  changePct: number;
  volume: number;
  marketCap: number;
  high?: number;
  low?: number;
  open?: number;
  prevClose?: number;
  preMarketPrice?: number;
  preMarketChangePct?: number;
  afterHoursPrice?: number;
  afterHoursChangePct?: number;
  peRatio?: number;
  eps?: number;
  dividendYield?: number;
  beta?: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
  marketStatus?: 'pre' | 'regular' | 'post' | 'closed';
  source: 'alphavantage' | 'yahoo' | 'coingecko' | 'stockdata' | 'mock';
}

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  url: string;
  source: string;
  publishedAt: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  sentimentScore: number; // -1 to 1
  tickers: string[];
  category: string;
}

export interface MacroSeries {
  id: string;
  name: string;
  value: number;
  unit: string;
  date: string;
  history: { date: string; value: number }[];
}

export interface FundamentalsData {
  symbol: string;
  peRatio: number;
  pbRatio: number;
  psRatio: number;
  evEbitda: number;
  debtEquity: number;
  roe: number;
  roa: number;
  grossMargin: number;
  operatingMargin: number;
  netMargin: number;
  revenueGrowthYoY: number;
  earningsGrowthYoY: number;
  dividendYield: number;
  payoutRatio: number;
  currentRatio: number;
  freeCashFlow: number;
  insiderOwnership: number;
  institutionalOwnership: number;
  shortFloat: number;
  analystRating: 'Strong Buy' | 'Buy' | 'Hold' | 'Sell' | 'Strong Sell';
  priceTarget: number;
  priceTargetHigh: number;
  priceTargetLow: number;
}

// ── Server-side cache ─────────────────────────────────────────────────────────

const cache = new Map<string, { data: unknown; ts: number }>();

function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.ts < ttlMs) return Promise.resolve(hit.data as T);
  return fn().then((data) => {
    cache.set(key, { data, ts: Date.now() });
    return data;
  });
}

// ── Alpha Vantage ──────────────────────────────────────────────────────────────

const AV_KEY = process.env.ALPHA_VANTAGE_API_KEY;
const AV_BASE = 'https://www.alphavantage.co/query';

async function fetchAlphaVantageQuote(symbol: string): Promise<Quote | null> {
  if (!AV_KEY) return null;
  try {
    const r = await fetch(`${AV_BASE}?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${AV_KEY}`, {
      next: { revalidate: 60 },
    });
    const j = await r.json();
    const q = j['Global Quote'];
    if (!q || !q['05. price']) return null;
    const price = parseFloat(q['05. price']);
    const prevClose = parseFloat(q['08. previous close']);
    const change = parseFloat(q['09. change']);
    const changePct = parseFloat(q['10. change percent'].replace('%', ''));
    return {
      symbol,
      price,
      change,
      changePct,
      volume: parseInt(q['06. volume']) || 0,
      marketCap: 0,
      high: parseFloat(q['03. high']),
      low: parseFloat(q['04. low']),
      open: parseFloat(q['02. open']),
      prevClose,
      source: 'alphavantage',
    };
  } catch {
    return null;
  }
}

async function fetchAlphaVantageFundamentals(symbol: string): Promise<Partial<FundamentalsData> | null> {
  if (!AV_KEY) return null;
  try {
    const r = await fetch(`${AV_BASE}?function=OVERVIEW&symbol=${symbol}&apikey=${AV_KEY}`, {
      next: { revalidate: 3600 },
    });
    const j = await r.json();
    if (!j.Symbol) return null;
    return {
      symbol: j.Symbol,
      peRatio: parseFloat(j.PERatio) || 0,
      pbRatio: parseFloat(j.PriceToBookRatio) || 0,
      psRatio: parseFloat(j.PriceToSalesRatioTTM) || 0,
      evEbitda: parseFloat(j.EVToEBITDA) || 0,
      roe: parseFloat(j.ReturnOnEquityTTM) * 100 || 0,
      roa: parseFloat(j.ReturnOnAssetsTTM) * 100 || 0,
      grossMargin: parseFloat(j.GrossProfitTTM) || 0,
      operatingMargin: parseFloat(j.OperatingMarginTTM) * 100 || 0,
      netMargin: parseFloat(j.ProfitMargin) * 100 || 0,
      revenueGrowthYoY: parseFloat(j.QuarterlyRevenueGrowthYOY) * 100 || 0,
      earningsGrowthYoY: parseFloat(j.QuarterlyEarningsGrowthYOY) * 100 || 0,
      dividendYield: parseFloat(j.DividendYield) * 100 || 0,
      beta: parseFloat(j.Beta) || 1,
      fiftyTwoWeekHigh: parseFloat(j['52WeekHigh']) || 0,
      fiftyTwoWeekLow: parseFloat(j['52WeekLow']) || 0,
      analystRating: mapAVRating(j.AnalystRatingBuy, j.AnalystRatingSell),
      priceTarget: parseFloat(j.AnalystTargetPrice) || 0,
    };
  } catch {
    return null;
  }
}

function mapAVRating(buy: string, sell: string): FundamentalsData['analystRating'] {
  const b = parseFloat(buy) || 0;
  const s = parseFloat(sell) || 0;
  if (b > s * 3) return 'Strong Buy';
  if (b > s) return 'Buy';
  if (s > b * 3) return 'Strong Sell';
  if (s > b) return 'Sell';
  return 'Hold';
}

// ── MarketAux News ─────────────────────────────────────────────────────────────

const MAUX_KEY = process.env.MARKETAUX_API_KEY;

export async function fetchMarketAuxNews(symbols?: string[]): Promise<NewsItem[]> {
  if (!MAUX_KEY) return [];
  try {
    const symbolParam = symbols?.length ? `&symbols=${symbols.slice(0, 5).join(',')}` : '';
    const r = await fetch(
      `https://api.marketaux.com/v1/news/all?filter_entities=true&language=en&limit=20${symbolParam}&api_token=${MAUX_KEY}`,
      { next: { revalidate: 300 } }
    );
    const j = await r.json();
    if (!j.data) return [];
    return j.data.map((item: any): NewsItem => ({
      id: item.uuid,
      title: item.title,
      summary: item.description || item.snippet || '',
      url: item.url,
      source: item.source,
      publishedAt: item.published_at,
      sentiment: item.entities?.[0]?.sentiment_score > 0.1 ? 'positive'
        : item.entities?.[0]?.sentiment_score < -0.1 ? 'negative' : 'neutral',
      sentimentScore: item.entities?.[0]?.sentiment_score ?? 0,
      tickers: (item.entities || []).map((e: any) => e.symbol).filter(Boolean),
      category: item.categories?.[0]?.label?.toLowerCase() ?? 'general',
    }));
  } catch {
    return [];
  }
}

// ── FRED Macro Data ────────────────────────────────────────────────────────────

const FRED_KEY = process.env.FRED_API_KEY;
const FRED_BASE = 'https://api.stlouisfed.org/fred';

export const FRED_SERIES: Record<string, { name: string; unit: string }> = {
  'GDP': { name: 'US GDP (Quarterly)', unit: 'Billions USD' },
  'CPIAUCSL': { name: 'CPI (All Urban)', unit: 'Index' },
  'UNRATE': { name: 'Unemployment Rate', unit: '%' },
  'FEDFUNDS': { name: 'Fed Funds Rate', unit: '%' },
  'DGS10': { name: 'US 10Y Treasury', unit: '%' },
  'DGS2': { name: 'US 2Y Treasury', unit: '%' },
  'DGS30': { name: 'US 30Y Treasury', unit: '%' },
  'DTWEXBGS': { name: 'US Dollar Index', unit: 'Index' },
  'VIXCLS': { name: 'VIX (Volatility)', unit: 'Index' },
  'M2SL': { name: 'M2 Money Supply', unit: 'Billions USD' },
  'HOUST': { name: 'Housing Starts', unit: 'Thousands' },
  'INDPRO': { name: 'Industrial Production', unit: 'Index' },
};

export async function fetchFREDSeries(seriesId: string, limit = 24): Promise<MacroSeries | null> {
  if (!FRED_KEY) return getMockMacroSeries(seriesId);
  return cached(`fred_${seriesId}`, 3600_000, async () => {
    try {
      const r = await fetch(
        `${FRED_BASE}/series/observations?series_id=${seriesId}&api_key=${FRED_KEY}&file_type=json&sort_order=desc&limit=${limit}`,
        { next: { revalidate: 3600 } }
      );
      const j = await r.json();
      if (!j.observations?.length) return getMockMacroSeries(seriesId);
      const history = j.observations
        .filter((o: any) => o.value !== '.')
        .map((o: any) => ({ date: o.date, value: parseFloat(o.value) }))
        .reverse();
      const latest = history[history.length - 1];
      const meta = FRED_SERIES[seriesId] ?? { name: seriesId, unit: '' };
      return {
        id: seriesId,
        name: meta.name,
        value: latest?.value ?? 0,
        unit: meta.unit,
        date: latest?.date ?? '',
        history,
      };
    } catch {
      return getMockMacroSeries(seriesId);
    }
  });
}

function getMockMacroSeries(seriesId: string): MacroSeries {
  const meta = FRED_SERIES[seriesId] ?? { name: seriesId, unit: '' };
  const mockValues: Record<string, number> = {
    'GDP': 27360, 'CPIAUCSL': 314.2, 'UNRATE': 3.9, 'FEDFUNDS': 5.33,
    'DGS10': 4.58, 'DGS2': 4.89, 'DGS30': 4.72, 'DTWEXBGS': 106.4,
    'VIXCLS': 14.8, 'M2SL': 20800, 'HOUST': 1421, 'INDPRO': 103.1,
  };
  const base = mockValues[seriesId] ?? 100;
  const history = Array.from({ length: 24 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - (23 - i));
    return {
      date: d.toISOString().split('T')[0],
      value: parseFloat((base * (0.95 + Math.random() * 0.1)).toFixed(2)),
    };
  });
  return { id: seriesId, name: meta.name, value: history[history.length - 1].value, unit: meta.unit, date: history[history.length - 1].date, history };
}

// ── Yahoo Finance extended (pre/after market) ─────────────────────────────────

export async function fetchYahooExtended(symbol: string): Promise<Partial<Quote>> {
  const yahooSym = symbol.replace('/', '').replace(' ', '-');
  try {
    const r = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${yahooSym}?range=1d&interval=1m`,
      { headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json' }, next: { revalidate: 60 } }
    );
    const j = await r.json();
    const meta = j?.chart?.result?.[0]?.meta;
    if (!meta) return {};
    const marketState = meta.marketState as string;
    const result: Partial<Quote> = {
      marketStatus: marketState === 'PRE' ? 'pre' : marketState === 'POST' || marketState === 'POSTPOST' ? 'post' : marketState === 'REGULAR' ? 'regular' : 'closed',
    };
    if (meta.preMarketPrice) {
      result.preMarketPrice = meta.preMarketPrice;
      result.preMarketChangePct = ((meta.preMarketPrice - meta.chartPreviousClose) / meta.chartPreviousClose) * 100;
    }
    if (meta.postMarketPrice) {
      result.afterHoursPrice = meta.postMarketPrice;
      result.afterHoursChangePct = ((meta.postMarketPrice - meta.regularMarketPrice) / meta.regularMarketPrice) * 100;
    }
    return result;
  } catch {
    return {};
  }
}

// ── Fundamentals (Alpha Vantage → mock fallback) ───────────────────────────────

const MOCK_FUNDAMENTALS: Record<string, Partial<FundamentalsData>> = {
  'AAPL': { peRatio: 29.4, pbRatio: 47.2, psRatio: 7.8, grossMargin: 45.6, operatingMargin: 30.1, netMargin: 25.3, roe: 147.0, roa: 30.2, revenueGrowthYoY: 2.1, earningsGrowthYoY: 8.4, dividendYield: 0.52, beta: 1.21, analystRating: 'Buy', priceTarget: 230, priceTargetHigh: 260, priceTargetLow: 180 },
  'MSFT': { peRatio: 36.1, pbRatio: 13.4, psRatio: 12.3, grossMargin: 69.8, operatingMargin: 44.6, netMargin: 35.8, roe: 38.9, roa: 19.4, revenueGrowthYoY: 17.6, earningsGrowthYoY: 20.1, dividendYield: 0.71, beta: 0.89, analystRating: 'Strong Buy', priceTarget: 480, priceTargetHigh: 520, priceTargetLow: 380 },
  'NVDA': { peRatio: 64.2, pbRatio: 34.1, psRatio: 25.4, grossMargin: 75.4, operatingMargin: 54.2, netMargin: 55.7, roe: 91.3, roa: 42.1, revenueGrowthYoY: 122.4, earningsGrowthYoY: 481.3, dividendYield: 0.03, beta: 1.67, analystRating: 'Strong Buy', priceTarget: 165, priceTargetHigh: 220, priceTargetLow: 100 },
  'TSLA': { peRatio: 72.1, pbRatio: 11.2, psRatio: 6.4, grossMargin: 17.1, operatingMargin: 2.0, netMargin: 3.2, roe: 14.8, roa: 6.2, revenueGrowthYoY: -9.0, earningsGrowthYoY: -71.2, dividendYield: 0, beta: 2.31, analystRating: 'Hold', priceTarget: 210, priceTargetHigh: 350, priceTargetLow: 85 },
  'GOOGL': { peRatio: 24.8, pbRatio: 6.9, psRatio: 5.8, grossMargin: 56.9, operatingMargin: 27.4, netMargin: 23.9, roe: 30.1, roa: 17.8, revenueGrowthYoY: 15.4, earningsGrowthYoY: 31.4, dividendYield: 0, beta: 1.05, analystRating: 'Strong Buy', priceTarget: 200, priceTargetHigh: 230, priceTargetLow: 150 },
};

export async function getFundamentals(symbol: string): Promise<FundamentalsData> {
  const live = await cached(`fundamentals_${symbol}`, 3600_000, () => fetchAlphaVantageFundamentals(symbol));
  const mock = MOCK_FUNDAMENTALS[symbol] ?? {};
  const defaults: FundamentalsData = {
    symbol,
    peRatio: 20 + Math.random() * 30,
    pbRatio: 2 + Math.random() * 8,
    psRatio: 2 + Math.random() * 10,
    evEbitda: 15 + Math.random() * 20,
    debtEquity: 0.3 + Math.random() * 1.5,
    roe: 10 + Math.random() * 30,
    roa: 5 + Math.random() * 20,
    grossMargin: 30 + Math.random() * 40,
    operatingMargin: 10 + Math.random() * 30,
    netMargin: 5 + Math.random() * 25,
    revenueGrowthYoY: -5 + Math.random() * 30,
    earningsGrowthYoY: -10 + Math.random() * 40,
    dividendYield: Math.random() * 3,
    payoutRatio: Math.random() * 60,
    currentRatio: 1 + Math.random() * 2,
    freeCashFlow: 1e9 + Math.random() * 50e9,
    insiderOwnership: 1 + Math.random() * 20,
    institutionalOwnership: 50 + Math.random() * 40,
    shortFloat: 1 + Math.random() * 10,
    analystRating: 'Hold',
    priceTarget: 0,
    priceTargetHigh: 0,
    priceTargetLow: 0,
  };
  return { ...defaults, ...mock, ...(live ?? {}) } as FundamentalsData;
}

// ── Market Internals (breadth data) ──────────────────────────────────────────

export interface MarketInternals {
  advancingStocks: number;
  decliningStocks: number;
  unchangedStocks: number;
  newHighs: number;
  newLows: number;
  putCallRatio: number;
  fearGreedIndex: number;
  fearGreedLabel: string;
  vix: number;
  tickerData: { time: string; ad: number; cumAD: number }[];
}

export function getMockMarketInternals(): MarketInternals {
  const adv = 1800 + Math.floor(Math.random() * 800);
  const dec = 800 + Math.floor(Math.random() * 600);
  const fgi = Math.floor(30 + Math.random() * 50);
  const tickerData = Array.from({ length: 78 }, (_, i) => {
    const hour = 9 + Math.floor(i / 12);
    const min = (i % 12) * 5;
    const ad = Math.floor((Math.random() - 0.4) * 200);
    return { time: `${hour}:${String(min).padStart(2, '0')}`, ad, cumAD: 0 };
  });
  let cum = 0;
  tickerData.forEach(d => { cum += d.ad; d.cumAD = cum; });
  return {
    advancingStocks: adv,
    decliningStocks: dec,
    unchangedStocks: 500 - Math.floor(Math.random() * 200),
    newHighs: 80 + Math.floor(Math.random() * 120),
    newLows: 20 + Math.floor(Math.random() * 60),
    putCallRatio: parseFloat((0.6 + Math.random() * 0.8).toFixed(2)),
    fearGreedIndex: fgi,
    fearGreedLabel: fgi < 25 ? 'Extreme Fear' : fgi < 40 ? 'Fear' : fgi < 60 ? 'Neutral' : fgi < 75 ? 'Greed' : 'Extreme Greed',
    vix: parseFloat((12 + Math.random() * 20).toFixed(2)),
    tickerData,
  };
}

// ── Unified quote fetcher ─────────────────────────────────────────────────────

export async function getQuote(symbol: string): Promise<Quote | null> {
  // Try Alpha Vantage for US stocks first
  if (AV_KEY && !symbol.includes('-USD') && !symbol.startsWith('^')) {
    const av = await cached(`quote_av_${symbol}`, 60_000, () => fetchAlphaVantageQuote(symbol));
    if (av) {
      const ext = await cached(`ext_${symbol}`, 60_000, () => fetchYahooExtended(symbol));
      return { ...av, ...ext };
    }
  }
  return null;
}

// ── Yield curve ──────────────────────────────────────────────────────────────

export async function getYieldCurve(): Promise<{ maturity: string; yield: number }[]> {
  const maturities = [
    { label: '3M', id: 'DTB3' },
    { label: '6M', id: 'DTB6' },
    { label: '1Y', id: 'DGS1' },
    { label: '2Y', id: 'DGS2' },
    { label: '5Y', id: 'DGS5' },
    { label: '10Y', id: 'DGS10' },
    { label: '30Y', id: 'DGS30' },
  ];
  // Mock yield curve (inverted at short end - realistic for current env)
  const mockYields = [5.28, 5.31, 5.18, 4.89, 4.65, 4.58, 4.72];
  if (!FRED_KEY) {
    return maturities.map((m, i) => ({ maturity: m.label, yield: mockYields[i] }));
  }
  const results = await Promise.all(
    maturities.map(async (m, i) => {
      const series = await fetchFREDSeries(m.id, 1);
      return { maturity: m.label, yield: series?.value ?? mockYields[i] };
    })
  );
  return results;
}

import { NextResponse } from 'next/server';

// ── Symbol mappings ─────────────────────────────────────────────────────────

const COINGECKO_MAP: Record<string, string> = {
  'BTC-USD': 'bitcoin',
  'ETH-USD': 'ethereum',
  'SOL-USD': 'solana',
  'BNB-USD': 'binancecoin',
  'XRP-USD': 'ripple',
};

const YAHOO_MAP: Record<string, string> = {
  'AAPL': 'AAPL',
  'MSFT': 'MSFT',
  'NVDA': 'NVDA',
  'GOOGL': 'GOOGL',
  'AMZN': 'AMZN',
  'META': 'META',
  'TSLA': 'TSLA',
  'BRK.B': 'BRK-B',
  'JPM': 'JPM',
  'V': 'V',
  'EUR/USD': 'EURUSD=X',
  'GBP/USD': 'GBPUSD=X',
  'GC=F': 'GC=F',
  'CL=F': 'CL=F',
  'SI=F': 'SI=F',
  // Indices
  'SPY': 'SPY',
  'QQQ': 'QQQ',
  'DIA': 'DIA',
  '^VIX': '^VIX',
  '^GSPC': '^GSPC',
  '^IXIC': '^IXIC',
  '^DJI': '^DJI',
};

// ── Types ────────────────────────────────────────────────────────────────────

export interface PriceEntry {
  price: number;
  change: number;
  changePct: number;
  volume: number;
  marketCap: number;
  high?: number;
  low?: number;
  open?: number;
  prevClose?: number;
}

// ── Server-side cache (1 minute TTL) ─────────────────────────────────────────

let cache: { data: Record<string, PriceEntry>; ts: number } | null = null;
const CACHE_TTL = 60_000;

// ── CoinGecko ────────────────────────────────────────────────────────────────

async function fetchCryptoPrices(): Promise<Record<string, PriceEntry>> {
  const ids = Object.values(COINGECKO_MAP).join(',');
  const url =
    `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${ids}` +
    `&order=market_cap_desc&per_page=10&page=1&price_change_percentage=24h`;

  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
    next: { revalidate: 60 },
  });
  if (!res.ok) throw new Error(`CoinGecko ${res.status}`);

  const data = await res.json();
  const idToSymbol = Object.fromEntries(
    Object.entries(COINGECKO_MAP).map(([sym, id]) => [id, sym])
  );

  const result: Record<string, PriceEntry> = {};
  for (const coin of data) {
    const symbol = idToSymbol[coin.id];
    if (symbol) {
      result[symbol] = {
        price: coin.current_price,
        change: coin.price_change_24h ?? 0,
        changePct: coin.price_change_percentage_24h ?? 0,
        volume: coin.total_volume ?? 0,
        marketCap: coin.market_cap ?? 0,
        high: coin.high_24h,
        low: coin.low_24h,
      };
    }
  }
  return result;
}

// ── Yahoo Finance v8 chart (single symbol, current price) ────────────────────

async function fetchYahooQuote(ourSymbol: string): Promise<PriceEntry | null> {
  const yahooSym = YAHOO_MAP[ourSymbol];
  if (!yahooSym) return null;

  try {
    const url =
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSym)}` +
      `?interval=1d&range=5d&includePrePost=false`;

    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
          '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Accept: 'application/json',
        Referer: 'https://finance.yahoo.com',
      },
    });
    if (!res.ok) return null;

    const json = await res.json();
    const meta = json?.chart?.result?.[0]?.meta;
    if (!meta) return null;

    const price: number = meta.regularMarketPrice ?? 0;
    const prevClose: number =
      meta.chartPreviousClose ?? meta.previousClose ?? meta.regularMarketPreviousClose ?? price;
    const change = price - prevClose;
    const changePct = prevClose !== 0 ? (change / prevClose) * 100 : 0;

    return {
      price,
      change,
      changePct,
      volume: meta.regularMarketVolume ?? 0,
      marketCap: meta.marketCap ?? 0,
      high: meta.regularMarketDayHigh,
      low: meta.regularMarketDayLow,
      open: meta.regularMarketOpen,
      prevClose,
    };
  } catch {
    return null;
  }
}

async function fetchAllYahooPrices(): Promise<Record<string, PriceEntry>> {
  const symbols = Object.keys(YAHOO_MAP);
  const entries = await Promise.all(
    symbols.map(async (sym) => {
      const quote = await fetchYahooQuote(sym);
      return quote ? [sym, quote] : null;
    })
  );
  return Object.fromEntries(entries.filter(Boolean) as [string, PriceEntry][]);
}

// ── Route handler ─────────────────────────────────────────────────────────────

export async function GET() {
  const now = Date.now();

  if (cache && now - cache.ts < CACHE_TTL) {
    return NextResponse.json(cache.data);
  }

  const [cryptoPrices, yahooPrices] = await Promise.allSettled([
    fetchCryptoPrices(),
    fetchAllYahooPrices(),
  ]);

  const data: Record<string, PriceEntry> = {
    ...(cryptoPrices.status === 'fulfilled' ? cryptoPrices.value : {}),
    ...(yahooPrices.status === 'fulfilled' ? yahooPrices.value : {}),
  };

  if (Object.keys(data).length > 0) {
    cache = { data, ts: now };
  }

  return NextResponse.json(cache?.data ?? {});
}

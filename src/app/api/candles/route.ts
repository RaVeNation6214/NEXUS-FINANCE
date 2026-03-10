import { NextRequest, NextResponse } from 'next/server';
import { Candle } from '@/types';

// ── Symbol mappings ───────────────────────────────────────────────────────────

const COINGECKO_MAP: Record<string, string> = {
  'BTC-USD': 'bitcoin',
  'ETH-USD': 'ethereum',
  'SOL-USD': 'solana',
  'BNB-USD': 'binancecoin',
  'XRP-USD': 'ripple',
};

const YAHOO_OVERRIDE: Record<string, string> = {
  'BRK.B': 'BRK-B',
  'EUR/USD': 'EURUSD=X',
  'GBP/USD': 'GBPUSD=X',
};

// ── Cache (5 min TTL) ─────────────────────────────────────────────────────────

const candleCache = new Map<string, { candles: Candle[]; ts: number }>();
const CACHE_TTL = 5 * 60_000;

// ── CoinGecko OHLC ────────────────────────────────────────────────────────────

async function fetchCryptoCandles(coinId: string): Promise<Candle[]> {
  const url = `https://api.coingecko.com/api/v3/coins/${coinId}/ohlc?vs_currency=usd&days=90`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`CoinGecko OHLC ${res.status}`);

  // Returns [[timestamp_ms, open, high, low, close], ...]
  const data: [number, number, number, number, number][] = await res.json();
  return data
    .filter(([, o, , , c]) => o > 0 && c > 0)
    .map(([ts, open, high, low, close]) => ({
      ts,
      open,
      high,
      low,
      close,
      volume: 0, // Free CoinGecko OHLC doesn't include volume
    }));
}

// ── Yahoo Finance v8 chart ────────────────────────────────────────────────────

async function fetchYahooCandles(yahooSymbol: string): Promise<Candle[]> {
  const url =
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}` +
    `?interval=1d&range=3mo&includePrePost=false`;

  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
        '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      Accept: 'application/json',
      Referer: 'https://finance.yahoo.com',
    },
  });
  if (!res.ok) throw new Error(`Yahoo Finance chart ${res.status}`);

  const json = await res.json();
  const result = json?.chart?.result?.[0];
  if (!result) throw new Error('No chart data');

  const timestamps: number[] = result.timestamp ?? [];
  const q = result.indicators?.quote?.[0] ?? {};

  return timestamps
    .map((ts, i) => ({
      ts: ts * 1000,
      open: q.open?.[i] ?? 0,
      high: q.high?.[i] ?? 0,
      low: q.low?.[i] ?? 0,
      close: q.close?.[i] ?? 0,
      volume: q.volume?.[i] ?? 0,
    }))
    .filter((c) => c.open > 0 && c.close > 0);
}

// ── Route handler ─────────────────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  const symbol = req.nextUrl.searchParams.get('symbol');
  if (!symbol) {
    return NextResponse.json({ error: 'symbol required' }, { status: 400 });
  }

  const now = Date.now();
  const cached = candleCache.get(symbol);
  if (cached && now - cached.ts < CACHE_TTL) {
    return NextResponse.json(cached.candles);
  }

  try {
    let candles: Candle[];

    if (COINGECKO_MAP[symbol]) {
      candles = await fetchCryptoCandles(COINGECKO_MAP[symbol]);
    } else {
      const yahooSym = YAHOO_OVERRIDE[symbol] ?? symbol;
      candles = await fetchYahooCandles(yahooSym);
    }

    candleCache.set(symbol, { candles, ts: now });
    return NextResponse.json(candles);
  } catch (err) {
    // Return stale cache if available
    if (cached) return NextResponse.json(cached.candles);
    return NextResponse.json({ error: 'Failed to fetch candles' }, { status: 500 });
  }
}

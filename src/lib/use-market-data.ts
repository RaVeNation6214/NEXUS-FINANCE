'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Asset, Candle } from '@/types';
import { MARKET_ASSETS, generateCandles } from './mock-data';
import type { PriceEntry } from '@/app/api/prices/route';

type PriceMap = Record<string, PriceEntry>;

// Merge real API prices on top of mock asset metadata
function mergeAssets(prices: PriceMap): Asset[] {
  return MARKET_ASSETS.map((asset) => {
    const real = prices[asset.symbol];
    if (!real || !real.price) return asset;
    return {
      ...asset,
      price: real.price,
      change: real.change,
      changePct: real.changePct,
      volume: real.volume || asset.volume,
      marketCap: real.marketCap || asset.marketCap,
    };
  });
}

// ── useMarketAssets ───────────────────────────────────────────────────────────
// Returns all 20 assets with live prices merged in, auto-refreshes every minute.

export function useMarketAssets(refreshInterval = 60_000) {
  const [assets, setAssets] = useState<Asset[]>(MARKET_ASSETS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const pricesRef = useRef<PriceMap>({});

  const fetchPrices = useCallback(async () => {
    try {
      const res = await fetch('/api/prices');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const prices: PriceMap = await res.json();
      pricesRef.current = prices;
      setAssets(mergeAssets(prices));
      setLastUpdated(new Date());
      setError(null);
    } catch (e) {
      setError('Live data unavailable — showing last known prices');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPrices();
    const id = setInterval(fetchPrices, refreshInterval);
    return () => clearInterval(id);
  }, [fetchPrices, refreshInterval]);

  return { assets, loading, error, lastUpdated, refresh: fetchPrices };
}

// ── usePrices ─────────────────────────────────────────────────────────────────
// Lightweight hook for just the price map (used by ticker, etc.)

export function usePrices(refreshInterval = 60_000) {
  const [prices, setPrices] = useState<PriceMap>({});

  useEffect(() => {
    const load = () =>
      fetch('/api/prices')
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then(setPrices)
        .catch(() => {});

    load();
    const id = setInterval(load, refreshInterval);
    return () => clearInterval(id);
  }, [refreshInterval]);

  return prices;
}

// ── useCandles ────────────────────────────────────────────────────────────────
// Fetches OHLCV candle data for a given symbol, falls back to mock data.

export function useCandles(symbol: string) {
  const [candles, setCandles] = useState<Candle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!symbol) return;
    setLoading(true);
    setError(null);

    fetch(`/api/candles?symbol=${encodeURIComponent(symbol)}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setCandles(data);
        } else {
          throw new Error('Empty data');
        }
      })
      .catch(() => {
        setError('Using simulated data');
        // Generate realistic mock candles as fallback
        const asset = MARKET_ASSETS.find((a) => a.symbol === symbol);
        if (asset) setCandles(generateCandles(asset.price, 90, 0.022, 0.0003));
      })
      .finally(() => setLoading(false));
  }, [symbol]);

  return { candles, loading, error };
}

// ── useSinglePrice ────────────────────────────────────────────────────────────
// Get live price for one specific symbol (e.g. for a detail header)

export function useSinglePrice(symbol: string) {
  const prices = usePrices();
  return prices[symbol] ?? null;
}

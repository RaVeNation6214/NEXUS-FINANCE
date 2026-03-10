import { Candle } from '@/types';

// ── Helpers ───────────────────────────────────────────────────────────────────

function sma(data: number[], period: number): number[] {
  const result = new Array(data.length).fill(NaN);
  for (let i = period - 1; i < data.length; i++) {
    const sum = data.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
    result[i] = sum / period;
  }
  return result;
}

function ema(data: number[], period: number): number[] {
  const result = new Array(data.length).fill(NaN);
  const k = 2 / (period + 1);
  // Seed with SMA of first (period) values
  const seed = data.slice(0, period).reduce((a, b) => a + b, 0) / period;
  result[period - 1] = seed;
  for (let i = period; i < data.length; i++) {
    result[i] = data[i] * k + result[i - 1] * (1 - k);
  }
  return result;
}

function stddev(data: number[], period: number): number[] {
  const result = new Array(data.length).fill(NaN);
  for (let i = period - 1; i < data.length; i++) {
    const window = data.slice(i - period + 1, i + 1);
    const mean = window.reduce((a, b) => a + b, 0) / period;
    const variance = window.reduce((a, b) => a + (b - mean) ** 2, 0) / period;
    result[i] = Math.sqrt(variance);
  }
  return result;
}

// ── RSI ───────────────────────────────────────────────────────────────────────

export function computeRSI(closes: number[], period = 14): number[] {
  const result = new Array(closes.length).fill(NaN);
  if (closes.length < period + 1) return result;

  // Initial average gain/loss (simple mean)
  let avgGain = 0, avgLoss = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff > 0) avgGain += diff;
    else avgLoss -= diff;
  }
  avgGain /= period;
  avgLoss /= period;

  const rs0 = avgLoss === 0 ? 100 : avgGain / avgLoss;
  result[period] = 100 - 100 / (1 + rs0);

  // Wilder smoothing
  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    avgGain = (avgGain * (period - 1) + (diff > 0 ? diff : 0)) / period;
    avgLoss = (avgLoss * (period - 1) + (diff < 0 ? -diff : 0)) / period;
    const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    result[i] = 100 - 100 / (1 + rs);
  }
  return result;
}

// ── MACD ──────────────────────────────────────────────────────────────────────

export function computeMACD(
  closes: number[],
  fastPeriod = 12,
  slowPeriod = 26,
  signalPeriod = 9
): { macd: number[]; signal: number[]; histogram: number[] } {
  const ema12 = ema(closes, fastPeriod);
  const ema26 = ema(closes, slowPeriod);
  const macd = ema12.map((v, i) => (isNaN(v) || isNaN(ema26[i]) ? NaN : v - ema26[i]));

  // EMA of MACD for signal line (only over valid values)
  const signal = new Array(closes.length).fill(NaN);
  const validFrom = macd.findIndex((v) => !isNaN(v));
  if (validFrom >= 0) {
    const macdValid = macd.slice(validFrom);
    const sigValid = ema(macdValid, signalPeriod);
    sigValid.forEach((v, i) => { signal[validFrom + i] = v; });
  }

  const histogram = macd.map((v, i) => (isNaN(v) || isNaN(signal[i]) ? NaN : v - signal[i]));
  return { macd, signal, histogram };
}

// ── Bollinger Bands ───────────────────────────────────────────────────────────

export function computeBollingerBands(
  closes: number[],
  period = 20,
  multiplier = 2
): { upper: number[]; middle: number[]; lower: number[] } {
  const middle = sma(closes, period);
  const sd = stddev(closes, period);
  const upper = middle.map((v, i) => (isNaN(v) ? NaN : v + multiplier * sd[i]));
  const lower = middle.map((v, i) => (isNaN(v) ? NaN : v - multiplier * sd[i]));
  return { upper, middle, lower };
}

// ── Moving Averages ───────────────────────────────────────────────────────────

export function computeSMA(closes: number[], period: number): number[] {
  return sma(closes, period);
}

export function computeEMA(closes: number[], period: number): number[] {
  return ema(closes, period);
}

// ── VWAP ─────────────────────────────────────────────────────────────────────
// Cumulative VWAP from start of candle series

export function computeVWAP(candles: Candle[]): number[] {
  let cumTPV = 0, cumVol = 0;
  return candles.map((c) => {
    const tp = (c.high + c.low + c.close) / 3;
    cumTPV += tp * c.volume;
    cumVol += c.volume;
    return cumVol === 0 ? NaN : cumTPV / cumVol;
  });
}

// ── ATR ───────────────────────────────────────────────────────────────────────

export function computeATR(candles: Candle[], period = 14): number[] {
  const result = new Array(candles.length).fill(NaN);
  const tr: number[] = [candles[0].high - candles[0].low];

  for (let i = 1; i < candles.length; i++) {
    const hl = candles[i].high - candles[i].low;
    const hc = Math.abs(candles[i].high - candles[i - 1].close);
    const lc = Math.abs(candles[i].low - candles[i - 1].close);
    tr.push(Math.max(hl, hc, lc));
  }

  // Wilder smooth
  if (tr.length < period) return result;
  let atr = tr.slice(0, period).reduce((a, b) => a + b, 0) / period;
  result[period - 1] = atr;
  for (let i = period; i < tr.length; i++) {
    atr = (atr * (period - 1) + tr[i]) / period;
    result[i] = atr;
  }
  return result;
}

// ── Historical Volatility (annualised) ───────────────────────────────────────

export function computeHistoricalVolatility(closes: number[], period = 20): number {
  if (closes.length < period + 1) return NaN;
  const logReturns = [];
  for (let i = closes.length - period; i < closes.length; i++) {
    logReturns.push(Math.log(closes[i] / closes[i - 1]));
  }
  const mean = logReturns.reduce((a, b) => a + b, 0) / logReturns.length;
  const variance = logReturns.reduce((a, b) => a + (b - mean) ** 2, 0) / logReturns.length;
  return Math.sqrt(variance * 252) * 100; // annualised %
}

// ── Convenience: get all latest indicator values ──────────────────────────────

export interface IndicatorSnapshot {
  rsi: number;
  macd: number;
  macdSignal: number;
  macdHistogram: number;
  bbUpper: number;
  bbMiddle: number;
  bbLower: number;
  bbPosition: number; // 0-1 where price sits within bands
  sma20: number;
  sma50: number;
  sma200: number;
  ema12: number;
  ema26: number;
  vwap: number;
  atr: number;
  historicalVol: number;
  priceVsSma20: number; // % above/below
  priceVsSma50: number;
  priceVsSma200: number;
}

export function getIndicatorSnapshot(candles: Candle[]): IndicatorSnapshot {
  const closes = candles.map((c) => c.close);
  const last = closes[closes.length - 1];

  const rsiSeries = computeRSI(closes);
  const { macd, signal, histogram } = computeMACD(closes);
  const bb = computeBollingerBands(closes);
  const sma20s = computeSMA(closes, 20);
  const sma50s = computeSMA(closes, 50);
  const sma200s = computeSMA(closes, 200);
  const ema12s = computeEMA(closes, 12);
  const ema26s = computeEMA(closes, 26);
  const vwapSeries = computeVWAP(candles);
  const atrSeries = computeATR(candles);
  const histVol = computeHistoricalVolatility(closes);

  const n = closes.length - 1;
  const bbU = bb.upper[n];
  const bbL = bb.lower[n];
  const bbPos = bbU !== bbL ? (last - bbL) / (bbU - bbL) : 0.5;

  const s20 = sma20s[n];
  const s50 = sma50s[n];
  const s200 = sma200s[n];

  return {
    rsi: rsiSeries[n] ?? 50,
    macd: macd[n] ?? 0,
    macdSignal: signal[n] ?? 0,
    macdHistogram: histogram[n] ?? 0,
    bbUpper: bbU ?? last * 1.05,
    bbMiddle: bb.middle[n] ?? last,
    bbLower: bbL ?? last * 0.95,
    bbPosition: bbPos,
    sma20: s20 ?? last,
    sma50: s50 ?? last,
    sma200: s200 ?? last,
    ema12: ema12s[n] ?? last,
    ema26: ema26s[n] ?? last,
    vwap: vwapSeries[n] ?? last,
    atr: atrSeries[n] ?? 0,
    historicalVol: histVol,
    priceVsSma20: s20 ? ((last - s20) / s20) * 100 : 0,
    priceVsSma50: s50 ? ((last - s50) / s50) * 100 : 0,
    priceVsSma200: s200 ? ((last - s200) / s200) * 100 : 0,
  };
}

// ── Simple rule-based signal ──────────────────────────────────────────────────

export type Signal = 'STRONG_BUY' | 'BUY' | 'HOLD' | 'SELL' | 'STRONG_SELL';

export function getRuleBasedSignal(snap: IndicatorSnapshot): { signal: Signal; confidence: number; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];

  // RSI
  if (snap.rsi < 30) { score += 2; reasons.push('RSI oversold (<30) — potential reversal'); }
  else if (snap.rsi < 45) { score += 1; reasons.push('RSI neutral-bullish zone'); }
  else if (snap.rsi > 70) { score -= 2; reasons.push('RSI overbought (>70) — potential correction'); }
  else if (snap.rsi > 55) { score -= 1; reasons.push('RSI elevated'); }

  // MACD
  if (snap.macdHistogram > 0 && snap.macd > snap.macdSignal) { score += 1; reasons.push('MACD above signal — bullish momentum'); }
  if (snap.macdHistogram < 0 && snap.macd < snap.macdSignal) { score -= 1; reasons.push('MACD below signal — bearish momentum'); }

  // Bollinger Bands
  if (snap.bbPosition < 0.15) { score += 1; reasons.push('Price near lower BB — oversold territory'); }
  if (snap.bbPosition > 0.85) { score -= 1; reasons.push('Price near upper BB — overbought territory'); }

  // Moving averages
  if (snap.priceVsSma20 > 0 && snap.priceVsSma50 > 0) { score += 1; reasons.push('Price above SMA20 and SMA50 — uptrend confirmed'); }
  if (snap.priceVsSma200 > 0) { score += 1; reasons.push('Price above SMA200 — long-term uptrend'); }
  if (snap.priceVsSma20 < 0 && snap.priceVsSma50 < 0) { score -= 1; reasons.push('Price below SMA20 and SMA50 — downtrend'); }
  if (snap.priceVsSma200 < 0) { score -= 1; reasons.push('Price below SMA200 — long-term downtrend'); }

  const confidence = Math.min(95, 50 + Math.abs(score) * 10);

  let signal: Signal;
  if (score >= 3) signal = 'STRONG_BUY';
  else if (score >= 1) signal = 'BUY';
  else if (score <= -3) signal = 'STRONG_SELL';
  else if (score <= -1) signal = 'SELL';
  else signal = 'HOLD';

  return { signal, confidence, reasons };
}

// ── Manipulation detection ────────────────────────────────────────────────────

export interface ManipulationAlert {
  type: 'pump_and_dump' | 'abnormal_volume' | 'price_spike' | 'wash_trading';
  severity: 'low' | 'medium' | 'high';
  message: string;
  priceChange: number;
  volumeMultiplier: number;
}

export function detectManipulation(candles: Candle[]): ManipulationAlert[] {
  const alerts: ManipulationAlert[] = [];
  if (candles.length < 20) return alerts;

  const recent = candles.slice(-5);
  const historical = candles.slice(-30, -5);

  const avgVol = historical.reduce((s, c) => s + c.volume, 0) / historical.length;
  const avgPriceChange = historical.reduce((s, c) => s + Math.abs(c.close - c.open) / c.open, 0) / historical.length * 100;

  for (const c of recent) {
    const volMultiplier = avgVol > 0 ? c.volume / avgVol : 1;
    const priceChange = Math.abs(c.close - c.open) / c.open * 100;

    if (priceChange > 20 && volMultiplier > 5) {
      alerts.push({ type: 'pump_and_dump', severity: 'high', message: `Extreme price move (${priceChange.toFixed(1)}%) with ${volMultiplier.toFixed(1)}x average volume`, priceChange, volumeMultiplier: volMultiplier });
    } else if (volMultiplier > 4) {
      alerts.push({ type: 'abnormal_volume', severity: 'medium', message: `Volume spike: ${volMultiplier.toFixed(1)}x above 25-day average`, priceChange, volumeMultiplier: volMultiplier });
    } else if (priceChange > 10) {
      alerts.push({ type: 'price_spike', severity: 'medium', message: `Unusual price movement: ${priceChange.toFixed(1)}% intraday`, priceChange, volumeMultiplier: volMultiplier });
    }
  }

  return alerts.slice(0, 3); // max 3 alerts
}

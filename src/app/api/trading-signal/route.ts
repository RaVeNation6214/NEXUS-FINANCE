import { NextRequest, NextResponse } from 'next/server';
import { Candle } from '@/types';
import {
  getIndicatorSnapshot,
  getRuleBasedSignal,
  detectManipulation,
  IndicatorSnapshot,
  ManipulationAlert,
  Signal,
} from '@/lib/indicators';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface AiAnalysis {
  summary: string;
  keyInsights: string[];
  riskLevel: 'low' | 'medium' | 'high';
  priceTarget: number | null;
  timeframe: string;
  catalysts: string[];
  risks: string[];
}

export interface TradingSignalResponse {
  symbol: string;
  signal: Signal;
  confidence: number;
  reasons: string[];
  indicators: IndicatorSnapshot;
  aiAnalysis: AiAnalysis;
  manipulationAlerts: ManipulationAlert[];
  cachedAt: number;
}

// ── Gemini config ─────────────────────────────────────────────────────────────

const GEMINI_API_KEY = 'AIzaSyB8WUFT2ktypRnxWXVvbQFN1zynoNCDj8k';
const GEMINI_MODEL = 'gemini-1.5-flash';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

// ── In-process cache (2 min TTL) ──────────────────────────────────────────────

const signalCache = new Map<string, { data: TradingSignalResponse; ts: number }>();
const CACHE_TTL = 2 * 60_000;

// ── Gemini helpers ────────────────────────────────────────────────────────────

function buildGeminiPrompt(symbol: string, snap: IndicatorSnapshot, signal: Signal, confidence: number): string {
  return `You are a professional financial analyst. Analyze the following technical indicators for ${symbol} and return a JSON object ONLY (no markdown, no explanation outside JSON).

INDICATOR SNAPSHOT:
- RSI (14): ${snap.rsi.toFixed(2)} ${snap.rsi < 30 ? '(oversold)' : snap.rsi > 70 ? '(overbought)' : '(neutral)'}
- MACD Line: ${snap.macd.toFixed(4)}
- MACD Signal: ${snap.macdSignal.toFixed(4)}
- MACD Histogram: ${snap.macdHistogram.toFixed(4)} ${snap.macdHistogram > 0 ? '(bullish)' : '(bearish)'}
- Bollinger Band Position: ${(snap.bbPosition * 100).toFixed(1)}% (0%=lower band, 100%=upper band)
- BB Upper: ${snap.bbUpper.toFixed(2)}, Middle: ${snap.bbMiddle.toFixed(2)}, Lower: ${snap.bbLower.toFixed(2)}
- SMA 20: ${snap.sma20.toFixed(2)} (price ${snap.priceVsSma20 >= 0 ? 'above' : 'below'} by ${Math.abs(snap.priceVsSma20).toFixed(2)}%)
- SMA 50: ${snap.sma50.toFixed(2)} (price ${snap.priceVsSma50 >= 0 ? 'above' : 'below'} by ${Math.abs(snap.priceVsSma50).toFixed(2)}%)
- SMA 200: ${snap.sma200.toFixed(2)} (price ${snap.priceVsSma200 >= 0 ? 'above' : 'below'} by ${Math.abs(snap.priceVsSma200).toFixed(2)}%)
- EMA 12: ${snap.ema12.toFixed(2)}, EMA 26: ${snap.ema26.toFixed(2)}
- VWAP: ${snap.vwap.toFixed(2)}
- ATR (14): ${snap.atr.toFixed(4)}
- Historical Volatility (annualised): ${snap.historicalVol.toFixed(2)}%

RULE-BASED SIGNAL: ${signal} (confidence: ${confidence}%)

Return EXACTLY this JSON structure:
{
  "summary": "2-3 sentence analysis of the current technical picture",
  "keyInsights": ["insight 1", "insight 2", "insight 3", "insight 4"],
  "riskLevel": "low" | "medium" | "high",
  "priceTarget": <number or null>,
  "timeframe": "short-term (1-5 days) or medium-term (1-4 weeks) or long-term (1-3 months)",
  "catalysts": ["catalyst 1", "catalyst 2"],
  "risks": ["risk 1", "risk 2"]
}`;
}

async function callGemini(prompt: string): Promise<AiAnalysis> {
  const fallback: AiAnalysis = {
    summary: 'AI analysis temporarily unavailable. Please rely on the rule-based signal and indicator data.',
    keyInsights: ['Check RSI for overbought/oversold conditions', 'Monitor MACD crossovers for momentum shifts', 'Bollinger Band position indicates volatility regime', 'Price vs moving averages shows trend direction'],
    riskLevel: 'medium',
    priceTarget: null,
    timeframe: 'short-term (1-5 days)',
    catalysts: ['Technical breakout potential', 'Volume confirmation pending'],
    risks: ['Market volatility', 'Macro headwinds'],
  };

  try {
    const res = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 1024,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      console.error(`Gemini API error: ${res.status} ${res.statusText}`);
      return fallback;
    }

    const json = await res.json();
    const rawText: string = json?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

    if (!rawText) return fallback;

    // Strip any accidental markdown code fences
    const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();

    let parsed: Partial<AiAnalysis>;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      // Try extracting the first JSON object from the text
      const match = cleaned.match(/\{[\s\S]*\}/);
      if (!match) return fallback;
      try {
        parsed = JSON.parse(match[0]);
      } catch {
        return fallback;
      }
    }

    return {
      summary: typeof parsed.summary === 'string' ? parsed.summary : fallback.summary,
      keyInsights: Array.isArray(parsed.keyInsights) ? parsed.keyInsights.filter((s): s is string => typeof s === 'string') : fallback.keyInsights,
      riskLevel: (['low', 'medium', 'high'] as const).includes(parsed.riskLevel as 'low' | 'medium' | 'high')
        ? (parsed.riskLevel as 'low' | 'medium' | 'high')
        : fallback.riskLevel,
      priceTarget: typeof parsed.priceTarget === 'number' ? parsed.priceTarget : null,
      timeframe: typeof parsed.timeframe === 'string' ? parsed.timeframe : fallback.timeframe,
      catalysts: Array.isArray(parsed.catalysts) ? parsed.catalysts.filter((s): s is string => typeof s === 'string') : fallback.catalysts,
      risks: Array.isArray(parsed.risks) ? parsed.risks.filter((s): s is string => typeof s === 'string') : fallback.risks,
    };
  } catch (err) {
    console.error('Gemini call failed:', err);
    return fallback;
  }
}

// ── Route handler ─────────────────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  const symbol = req.nextUrl.searchParams.get('symbol');
  if (!symbol) {
    return NextResponse.json({ error: 'symbol query parameter is required' }, { status: 400 });
  }

  // Serve from cache if fresh
  const now = Date.now();
  const cached = signalCache.get(symbol);
  if (cached && now - cached.ts < CACHE_TTL) {
    return NextResponse.json(cached.data, {
      headers: {
        'Cache-Control': 'public, max-age=120, stale-while-revalidate=30',
        'X-Cache': 'HIT',
      },
    });
  }

  // ── 1. Fetch candles from internal /api/candles ───────────────────────────

  let candles: Candle[];
  try {
    const origin = req.nextUrl.origin;
    const candleRes = await fetch(
      `${origin}/api/candles?symbol=${encodeURIComponent(symbol)}`,
      { next: { revalidate: 300 } }
    );
    if (!candleRes.ok) {
      return NextResponse.json(
        { error: `Failed to fetch candles: HTTP ${candleRes.status}` },
        { status: 502 }
      );
    }
    const raw = await candleRes.json();
    if (!Array.isArray(raw) || raw.length < 30) {
      return NextResponse.json(
        { error: 'Insufficient candle data to compute indicators' },
        { status: 422 }
      );
    }
    candles = raw as Candle[];
  } catch (err) {
    console.error('Candle fetch error:', err);
    return NextResponse.json({ error: 'Internal error fetching candle data' }, { status: 500 });
  }

  // ── 2. Compute indicators ─────────────────────────────────────────────────

  const indicators = getIndicatorSnapshot(candles);
  const { signal, confidence, reasons } = getRuleBasedSignal(indicators);

  // ── 3. Detect manipulation ────────────────────────────────────────────────

  const manipulationAlerts = detectManipulation(candles);

  // ── 4. Call Gemini ────────────────────────────────────────────────────────

  const prompt = buildGeminiPrompt(symbol, indicators, signal, confidence);
  const aiAnalysis = await callGemini(prompt);

  // ── 5. Build response ─────────────────────────────────────────────────────

  const responseData: TradingSignalResponse = {
    symbol,
    signal,
    confidence,
    reasons,
    indicators,
    aiAnalysis,
    manipulationAlerts,
    cachedAt: now,
  };

  // Store in cache
  signalCache.set(symbol, { data: responseData, ts: now });

  return NextResponse.json(responseData, {
    headers: {
      'Cache-Control': 'public, max-age=120, stale-while-revalidate=30',
      'X-Cache': 'MISS',
    },
  });
}

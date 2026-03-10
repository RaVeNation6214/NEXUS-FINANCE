import { NextRequest, NextResponse } from 'next/server';
import { getMockBacktestResult } from '@/lib/mock-data';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { symbols, start_date, end_date, capital, code } = body;

    if (!code) {
      return NextResponse.json({ error: 'Strategy code is required' }, { status: 400 });
    }

    // Simulate backtest processing time
    await new Promise(r => setTimeout(r, 1500));

    // Return mock results (in production this would run actual backtesting)
    const result = getMockBacktestResult();

    return NextResponse.json({
      success: true,
      params: { symbols, start_date, end_date, capital },
      result,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const strategyId = searchParams.get('id');

  if (strategyId) {
    return NextResponse.json({
      id: strategyId,
      status: 'completed',
      result: getMockBacktestResult(),
    });
  }

  return NextResponse.json({ strategies: [] });
}

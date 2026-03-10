import { NextRequest, NextResponse } from 'next/server';
import { getMockPortfolio } from '@/lib/mock-data';

export async function GET(req: NextRequest) {
  return NextResponse.json(getMockPortfolio());
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, position } = body;

    if (action === 'add' && position) {
      const value = position.quantity * position.currentPrice;
      const pnl = (position.currentPrice - position.avgPrice) * position.quantity;
      return NextResponse.json({
        success: true,
        position: {
          ...position,
          id: Math.random().toString(36).substr(2, 9),
          value,
          pnl,
          pnlPct: ((position.currentPrice - position.avgPrice) / position.avgPrice) * 100,
        },
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

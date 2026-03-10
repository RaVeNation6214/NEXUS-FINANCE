import { NextRequest, NextResponse } from 'next/server';
import { MARKET_ASSETS, generateCandles, getMarketOverview } from '@/lib/mock-data';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type') || 'overview';
  const symbol = searchParams.get('symbol');
  const period = searchParams.get('period') || '180';

  try {
    if (type === 'overview') {
      return NextResponse.json(getMarketOverview());
    }

    if (type === 'candles' && symbol) {
      const asset = MARKET_ASSETS.find(a => a.symbol === symbol);
      if (!asset) {
        return NextResponse.json({ error: 'Symbol not found' }, { status: 404 });
      }
      const candles = generateCandles(asset.price, parseInt(period), 0.022, 0.0003);
      return NextResponse.json({ symbol, candles });
    }

    if (type === 'assets') {
      const assetType = searchParams.get('assetType');
      const filtered = assetType
        ? MARKET_ASSETS.filter(a => a.type === assetType)
        : MARKET_ASSETS;
      return NextResponse.json({ assets: filtered });
    }

    if (type === 'search') {
      const q = searchParams.get('q')?.toLowerCase() || '';
      const results = MARKET_ASSETS.filter(
        a => a.symbol.toLowerCase().includes(q) || a.name.toLowerCase().includes(q)
      ).slice(0, 10);
      return NextResponse.json({ results });
    }

    return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

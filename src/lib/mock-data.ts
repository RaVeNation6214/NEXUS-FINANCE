import { Asset, Candle, MarketOverview, Portfolio, BacktestResult } from '@/types';

export const MARKET_ASSETS: Asset[] = [
  { symbol: 'AAPL', name: 'Apple Inc.', price: 213.49, change: 3.21, changePct: 1.53, volume: 52_340_000, marketCap: 3.28e12, type: 'stock', sector: 'Technology' },
  { symbol: 'MSFT', name: 'Microsoft Corp.', price: 446.35, change: 5.82, changePct: 1.32, volume: 18_750_000, marketCap: 3.32e12, type: 'stock', sector: 'Technology' },
  { symbol: 'NVDA', name: 'NVIDIA Corp.', price: 131.38, change: -2.41, changePct: -1.80, volume: 245_600_000, marketCap: 3.23e12, type: 'stock', sector: 'Technology' },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', price: 192.22, change: 1.15, changePct: 0.60, volume: 23_100_000, marketCap: 2.35e12, type: 'stock', sector: 'Technology' },
  { symbol: 'AMZN', name: 'Amazon.com Inc.', price: 229.18, change: -1.82, changePct: -0.79, volume: 31_800_000, marketCap: 2.42e12, type: 'stock', sector: 'Consumer Discretionary' },
  { symbol: 'META', name: 'Meta Platforms', price: 582.10, change: 8.23, changePct: 1.43, volume: 15_600_000, marketCap: 1.48e12, type: 'stock', sector: 'Communication Services' },
  { symbol: 'TSLA', name: 'Tesla Inc.', price: 248.50, change: -5.30, changePct: -2.09, volume: 112_400_000, marketCap: 7.94e11, type: 'stock', sector: 'Consumer Discretionary' },
  { symbol: 'BRK.B', name: 'Berkshire Hathaway', price: 465.80, change: 2.10, changePct: 0.45, volume: 3_200_000, marketCap: 1.01e12, type: 'stock', sector: 'Financials' },
  { symbol: 'JPM', name: 'JPMorgan Chase', price: 230.15, change: 1.95, changePct: 0.86, volume: 8_900_000, marketCap: 6.62e11, type: 'stock', sector: 'Financials' },
  { symbol: 'V', name: 'Visa Inc.', price: 287.60, change: -0.85, changePct: -0.29, volume: 5_600_000, marketCap: 5.88e11, type: 'stock', sector: 'Financials' },
  { symbol: 'BTC-USD', name: 'Bitcoin', price: 67_842.30, change: 1_243.50, changePct: 1.87, volume: 28_900_000_000, marketCap: 1.34e12, type: 'crypto' },
  { symbol: 'ETH-USD', name: 'Ethereum', price: 3_521.80, change: -42.20, changePct: -1.18, volume: 14_200_000_000, marketCap: 4.23e11, type: 'crypto' },
  { symbol: 'SOL-USD', name: 'Solana', price: 182.45, change: 5.82, changePct: 3.29, volume: 2_800_000_000, marketCap: 8.55e10, type: 'crypto' },
  { symbol: 'BNB-USD', name: 'BNB', price: 612.30, change: -8.70, changePct: -1.40, volume: 1_800_000_000, marketCap: 8.96e10, type: 'crypto' },
  { symbol: 'XRP-USD', name: 'XRP', price: 0.6234, change: 0.0123, changePct: 2.01, volume: 2_100_000_000, marketCap: 3.51e10, type: 'crypto' },
  { symbol: 'EUR/USD', name: 'Euro/US Dollar', price: 1.0892, change: 0.0021, changePct: 0.19, volume: 0, marketCap: 0, type: 'forex' },
  { symbol: 'GBP/USD', name: 'British Pound/USD', price: 1.2734, change: -0.0018, changePct: -0.14, volume: 0, marketCap: 0, type: 'forex' },
  { symbol: 'GC=F', name: 'Gold Futures', price: 2384.50, change: 12.30, changePct: 0.52, volume: 142_000, marketCap: 0, type: 'commodity' },
  { symbol: 'CL=F', name: 'Crude Oil WTI', price: 82.45, change: -0.85, changePct: -1.02, volume: 312_000, marketCap: 0, type: 'commodity' },
  { symbol: 'SI=F', name: 'Silver Futures', price: 29.82, change: 0.42, changePct: 1.43, volume: 48_000, marketCap: 0, type: 'commodity' },
];

export function generateCandles(
  basePrice: number,
  count: number,
  volatility = 0.02,
  trend = 0.0002
): Candle[] {
  const candles: Candle[] = [];
  let price = basePrice * (0.7 + Math.random() * 0.3);
  const now = Date.now();
  const dayMs = 86400000;

  for (let i = count - 1; i >= 0; i--) {
    const change = price * volatility * (Math.random() - 0.5) * 2;
    const trendEffect = price * trend;
    const open = price;
    price = Math.max(price + change + trendEffect, price * 0.01);
    const close = price;
    const high = Math.max(open, close) * (1 + Math.random() * volatility * 0.5);
    const low = Math.min(open, close) * (1 - Math.random() * volatility * 0.5);
    const volume = Math.floor(basePrice * 1000 * (0.5 + Math.random()));

    candles.push({
      ts: now - i * dayMs,
      open: parseFloat(open.toFixed(2)),
      high: parseFloat(high.toFixed(2)),
      low: parseFloat(low.toFixed(2)),
      close: parseFloat(close.toFixed(2)),
      volume,
    });
  }
  return candles;
}

export function getMarketOverview(): MarketOverview {
  const sorted = [...MARKET_ASSETS].filter(a => a.type === 'stock');
  return {
    indices: [
      { symbol: 'SPY', name: 'S&P 500', value: 5482.87, change: 32.40, changePct: 0.59 },
      { symbol: 'QQQ', name: 'NASDAQ 100', value: 19234.56, change: -45.21, changePct: -0.23 },
      { symbol: 'DIA', name: 'Dow Jones', value: 40589.34, change: 124.75, changePct: 0.31 },
      { symbol: 'VIX', name: 'VIX', value: 13.82, change: -0.45, changePct: -3.15 },
    ],
    topGainers: [...sorted].sort((a, b) => b.changePct - a.changePct).slice(0, 5),
    topLosers: [...sorted].sort((a, b) => a.changePct - b.changePct).slice(0, 5),
    mostActive: [...sorted].sort((a, b) => b.volume - a.volume).slice(0, 5),
    sentiment: 68,
  };
}

export function getMockPortfolio(): Portfolio {
  return {
    id: 'portfolio-1',
    name: 'My Portfolio',
    totalValue: 125_840.52,
    totalCost: 98_500.00,
    totalPnl: 27_340.52,
    totalPnlPct: 27.76,
    cashBalance: 15_240.00,
    positions: [
      {
        id: '1', symbol: 'AAPL', name: 'Apple Inc.', quantity: 150, avgPrice: 165.20,
        currentPrice: 213.49, value: 32_023.50, pnl: 7_243.50, pnlPct: 29.24, type: 'stock',
      },
      {
        id: '2', symbol: 'NVDA', name: 'NVIDIA Corp.', quantity: 80, avgPrice: 95.40,
        currentPrice: 131.38, value: 10_510.40, pnl: 2_878.40, pnlPct: 37.72, type: 'stock',
      },
      {
        id: '3', symbol: 'BTC-USD', name: 'Bitcoin', quantity: 0.45, avgPrice: 52_000,
        currentPrice: 67_842.30, value: 30_529.04, pnl: 7_129.04, pnlPct: 30.46, type: 'crypto',
      },
      {
        id: '4', symbol: 'MSFT', name: 'Microsoft Corp.', quantity: 40, avgPrice: 380.00,
        currentPrice: 446.35, value: 17_854.00, pnl: 2_654.00, pnlPct: 17.46, type: 'stock',
      },
      {
        id: '5', symbol: 'TSLA', name: 'Tesla Inc.', quantity: 60, avgPrice: 275.00,
        currentPrice: 248.50, value: 14_910.00, pnl: -1_590.00, pnlPct: -9.64, type: 'stock',
      },
      {
        id: '6', symbol: 'ETH-USD', name: 'Ethereum', quantity: 1.8, avgPrice: 3_200.00,
        currentPrice: 3_521.80, value: 6_339.24, pnl: 579.24, pnlPct: 10.04, type: 'crypto',
      },
      {
        id: '7', symbol: 'GC=F', name: 'Gold', quantity: 2, avgPrice: 2_100.00,
        currentPrice: 2_384.50, value: 4_769.00, pnl: 569.00, pnlPct: 13.55, type: 'commodity',
      },
    ],
  };
}

export function getMockBacktestResult(): BacktestResult {
  const startDate = new Date('2020-01-01');
  const equity_curve = [];
  let value = 100000;
  let peak = value;

  for (let i = 0; i < 1460; i++) {
    const date = new Date(startDate.getTime() + i * 86400000);
    if (date.getDay() === 0 || date.getDay() === 6) continue;
    const dailyReturn = (Math.random() - 0.47) * 0.025;
    value *= 1 + dailyReturn;
    if (value > peak) peak = value;
    const drawdown = ((value - peak) / peak) * 100;
    equity_curve.push({
      date: date.toISOString().split('T')[0],
      value: parseFloat(value.toFixed(2)),
      drawdown: parseFloat(drawdown.toFixed(2)),
    });
  }

  return {
    equity_curve,
    sharpe_ratio: 1.42,
    max_drawdown: -28.3,
    total_return: ((value - 100000) / 100000) * 100,
    annual_return: 18.4,
    win_rate: 54.2,
    total_trades: 248,
    profitable_trades: 134,
    avg_trade_duration: '4.2 days',
    best_trade: 12.8,
    worst_trade: -8.4,
    volatility: 18.2,
    calmar_ratio: 0.65,
    sortino_ratio: 1.95,
    trades: [
      { date: '2024-01-15', symbol: 'AAPL', action: 'BUY', quantity: 100, price: 185.20 },
      { date: '2024-01-22', symbol: 'AAPL', action: 'SELL', quantity: 100, price: 196.50, pnl: 1130, pnlPct: 6.1 },
      { date: '2024-02-01', symbol: 'MSFT', action: 'BUY', quantity: 50, price: 415.00 },
      { date: '2024-02-12', symbol: 'MSFT', action: 'SELL', quantity: 50, price: 432.80, pnl: 890, pnlPct: 4.3 },
      { date: '2024-03-05', symbol: 'NVDA', action: 'BUY', quantity: 80, price: 82.40 },
      { date: '2024-03-18', symbol: 'NVDA', action: 'SELL', quantity: 80, price: 90.10, pnl: 616, pnlPct: 9.3 },
    ],
  };
}

export const SECTORS_DATA = [
  { sector: 'Technology', allocation: 42.3, value: 53_240, change: 2.3 },
  { sector: 'Crypto', allocation: 23.1, value: 29_080, change: -1.2 },
  { sector: 'Consumer Disc.', allocation: 11.8, value: 14_856, change: -0.8 },
  { sector: 'Financials', allocation: 8.4, value: 10_572, change: 1.1 },
  { sector: 'Commodities', allocation: 3.8, value: 4_785, change: 0.4 },
  { sector: 'Cash', allocation: 10.6, value: 13_347, change: 0.0 },
];

export const PERFORMANCE_DATA = Array.from({ length: 12 }, (_, i) => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const portfolio = (Math.random() - 0.4) * 12;
  const benchmark = (Math.random() - 0.45) * 8;
  return {
    month: months[i],
    portfolio: parseFloat(portfolio.toFixed(2)),
    benchmark: parseFloat(benchmark.toFixed(2)),
  };
});

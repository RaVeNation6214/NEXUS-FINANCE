export interface Candle {
  ts: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Asset {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePct: number;
  volume: number;
  marketCap: number;
  type: 'stock' | 'crypto' | 'forex' | 'commodity';
  sector?: string;
}

export interface PortfolioPosition {
  id: string;
  symbol: string;
  name: string;
  quantity: number;
  avgPrice: number;
  currentPrice: number;
  value: number;
  pnl: number;
  pnlPct: number;
  type: 'stock' | 'crypto' | 'forex' | 'commodity';
}

export interface Portfolio {
  id: string;
  name: string;
  totalValue: number;
  totalCost: number;
  totalPnl: number;
  totalPnlPct: number;
  positions: PortfolioPosition[];
  cashBalance: number;
}

export interface Strategy {
  id: string;
  name: string;
  description: string;
  code: string;
  createdAt: string;
}

export interface BacktestResult {
  equity_curve: { date: string; value: number; drawdown: number }[];
  sharpe_ratio: number;
  max_drawdown: number;
  total_return: number;
  annual_return: number;
  win_rate: number;
  total_trades: number;
  profitable_trades: number;
  avg_trade_duration: string;
  best_trade: number;
  worst_trade: number;
  volatility: number;
  calmar_ratio: number;
  sortino_ratio: number;
  trades: Trade[];
}

export interface Trade {
  date: string;
  symbol: string;
  action: 'BUY' | 'SELL';
  quantity: number;
  price: number;
  pnl?: number;
  pnlPct?: number;
}

export interface Alert {
  id: string;
  symbol: string;
  condition: 'above' | 'below' | 'crosses_up' | 'crosses_down';
  threshold: number;
  active: boolean;
  triggered: boolean;
  createdAt: string;
}

export interface MarketOverview {
  indices: IndexData[];
  topGainers: Asset[];
  topLosers: Asset[];
  mostActive: Asset[];
  sentiment: number;
}

export interface IndexData {
  symbol: string;
  name: string;
  value: number;
  change: number;
  changePct: number;
}

export interface TechnicalIndicators {
  rsi: number;
  macd: { macd: number; signal: number; histogram: number };
  sma20: number;
  sma50: number;
  sma200: number;
  bollingerBands: { upper: number; middle: number; lower: number };
  atr: number;
  volume: number;
  avgVolume: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

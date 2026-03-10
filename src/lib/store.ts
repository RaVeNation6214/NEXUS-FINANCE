import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Portfolio, Alert, Strategy, PortfolioPosition } from '@/types';
import { getMockPortfolio } from '@/lib/mock-data';
import { generateId as genId } from '@/lib/utils';

interface AppStore {
  portfolio: Portfolio;
  alerts: Alert[];
  strategies: Strategy[];
  watchlist: string[];

  // Portfolio actions
  addPosition: (position: Omit<PortfolioPosition, 'id' | 'value' | 'pnl' | 'pnlPct'>) => void;
  removePosition: (id: string) => void;
  updatePrices: (prices: Record<string, number>) => void;

  // Watchlist actions
  addToWatchlist: (symbol: string) => void;
  removeFromWatchlist: (symbol: string) => void;

  // Alert actions
  addAlert: (alert: Omit<Alert, 'id' | 'triggered' | 'createdAt'>) => void;
  removeAlert: (id: string) => void;
  toggleAlert: (id: string) => void;

  // Strategy actions
  saveStrategy: (strategy: Omit<Strategy, 'id' | 'createdAt'>) => void;
  removeStrategy: (id: string) => void;
}

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      portfolio: getMockPortfolio(),
      alerts: [
        { id: '1', symbol: 'BTC-USD', condition: 'above', threshold: 70000, active: true, triggered: false, createdAt: new Date().toISOString() },
        { id: '2', symbol: 'AAPL', condition: 'below', threshold: 200, active: true, triggered: false, createdAt: new Date().toISOString() },
        { id: '3', symbol: 'NVDA', condition: 'above', threshold: 150, active: false, triggered: false, createdAt: new Date().toISOString() },
      ],
      strategies: [
        {
          id: '1',
          name: 'Moving Average Crossover',
          description: 'Buy when 20-day SMA crosses above 50-day SMA',
          code: `# Moving Average Crossover Strategy
def strategy(data, params):
    fast_period = params.get('fast_period', 20)
    slow_period = params.get('slow_period', 50)

    data['sma_fast'] = data['close'].rolling(fast_period).mean()
    data['sma_slow'] = data['close'].rolling(slow_period).mean()

    data['signal'] = 0
    data.loc[data['sma_fast'] > data['sma_slow'], 'signal'] = 1
    data.loc[data['sma_fast'] < data['sma_slow'], 'signal'] = -1

    return data['signal']`,
          createdAt: new Date().toISOString(),
        },
        {
          id: '2',
          name: 'RSI Mean Reversion',
          description: 'Buy oversold (RSI<30), sell overbought (RSI>70)',
          code: `# RSI Mean Reversion Strategy
def strategy(data, params):
    period = params.get('period', 14)
    oversold = params.get('oversold', 30)
    overbought = params.get('overbought', 70)

    delta = data['close'].diff()
    gain = delta.clip(lower=0)
    loss = -delta.clip(upper=0)

    avg_gain = gain.rolling(period).mean()
    avg_loss = loss.rolling(period).mean()

    rs = avg_gain / avg_loss
    data['rsi'] = 100 - (100 / (1 + rs))

    data['signal'] = 0
    data.loc[data['rsi'] < oversold, 'signal'] = 1
    data.loc[data['rsi'] > overbought, 'signal'] = -1

    return data['signal']`,
          createdAt: new Date().toISOString(),
        },
      ],
      watchlist: ['AAPL', 'NVDA', 'BTC-USD', 'ETH-USD', 'MSFT', 'TSLA'],

      addPosition: (position) =>
        set((state) => {
          const value = position.quantity * position.currentPrice;
          const pnl = (position.currentPrice - position.avgPrice) * position.quantity;
          const pnlPct = ((position.currentPrice - position.avgPrice) / position.avgPrice) * 100;
          const newPosition: PortfolioPosition = {
            ...position,
            id: genId(),
            value,
            pnl,
            pnlPct,
          };
          const positions = [...state.portfolio.positions, newPosition];
          const totalValue = positions.reduce((sum, p) => sum + p.value, 0) + state.portfolio.cashBalance;
          const totalCost = positions.reduce((sum, p) => sum + p.avgPrice * p.quantity, 0);
          return {
            portfolio: {
              ...state.portfolio,
              positions,
              totalValue,
              totalCost,
              totalPnl: totalValue - totalCost - state.portfolio.cashBalance,
              totalPnlPct: ((totalValue - totalCost) / totalCost) * 100,
            },
          };
        }),

      removePosition: (id) =>
        set((state) => {
          const positions = state.portfolio.positions.filter((p) => p.id !== id);
          const totalValue = positions.reduce((sum, p) => sum + p.value, 0) + state.portfolio.cashBalance;
          const totalCost = positions.reduce((sum, p) => sum + p.avgPrice * p.quantity, 0);
          return {
            portfolio: {
              ...state.portfolio,
              positions,
              totalValue,
              totalCost,
              totalPnl: totalValue - totalCost,
              totalPnlPct: totalCost > 0 ? ((totalValue - totalCost) / totalCost) * 100 : 0,
            },
          };
        }),

      updatePrices: (prices) =>
        set((state) => {
          const positions = state.portfolio.positions.map((p) => {
            const currentPrice = prices[p.symbol] ?? p.currentPrice;
            const value = p.quantity * currentPrice;
            const pnl = (currentPrice - p.avgPrice) * p.quantity;
            const pnlPct = ((currentPrice - p.avgPrice) / p.avgPrice) * 100;
            return { ...p, currentPrice, value, pnl, pnlPct };
          });
          const totalValue = positions.reduce((sum, p) => sum + p.value, 0) + state.portfolio.cashBalance;
          const totalCost = positions.reduce((sum, p) => sum + p.avgPrice * p.quantity, 0);
          return {
            portfolio: {
              ...state.portfolio,
              positions,
              totalValue,
              totalCost,
              totalPnl: totalValue - totalCost,
              totalPnlPct: ((totalValue - totalCost) / totalCost) * 100,
            },
          };
        }),

      addToWatchlist: (symbol) =>
        set((state) => ({
          watchlist: state.watchlist.includes(symbol) ? state.watchlist : [...state.watchlist, symbol],
        })),

      removeFromWatchlist: (symbol) =>
        set((state) => ({ watchlist: state.watchlist.filter((s) => s !== symbol) })),

      addAlert: (alert) =>
        set((state) => ({
          alerts: [
            ...state.alerts,
            { ...alert, id: genId(), triggered: false, createdAt: new Date().toISOString() },
          ],
        })),

      removeAlert: (id) =>
        set((state) => ({ alerts: state.alerts.filter((a) => a.id !== id) })),

      toggleAlert: (id) =>
        set((state) => ({
          alerts: state.alerts.map((a) => (a.id === id ? { ...a, active: !a.active } : a)),
        })),

      saveStrategy: (strategy) =>
        set((state) => ({
          strategies: [
            ...state.strategies,
            { ...strategy, id: genId(), createdAt: new Date().toISOString() },
          ],
        })),

      removeStrategy: (id) =>
        set((state) => ({ strategies: state.strategies.filter((s) => s.id !== id) })),
    }),
    { name: 'nexus-finance-store' }
  )
);

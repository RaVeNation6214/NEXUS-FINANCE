import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Portfolio, Alert, Strategy, PortfolioPosition } from '@/types';
import { getMockPortfolio } from '@/lib/mock-data';
import { generateId } from '@/lib/utils';
import { useAuthStore } from '@/lib/auth-store';

// ── Per-user data shape ───────────────────────────────────────────────────────

interface PerUserData {
  portfolio: Portfolio;
  alerts: Alert[];
  watchlist: string[];
  strategies: Strategy[];
}

const defaultUserData = (): PerUserData => ({
  portfolio: getMockPortfolio(),
  alerts: [
    { id: '1', symbol: 'BTC-USD', condition: 'above', threshold: 70000, active: true, triggered: false, createdAt: new Date().toISOString() },
    { id: '2', symbol: 'AAPL', condition: 'below', threshold: 200, active: true, triggered: false, createdAt: new Date().toISOString() },
  ],
  watchlist: ['AAPL', 'NVDA', 'BTC-USD', 'ETH-USD', 'MSFT', 'TSLA'],
  strategies: [],
});

// ── Store definition ──────────────────────────────────────────────────────────

interface UserDataStore {
  users: Record<string, PerUserData>;

  // Ensure a user's data is initialized
  ensureUser: (userId: string) => void;

  // Portfolio
  addPosition: (userId: string, pos: Omit<PortfolioPosition, 'id' | 'value' | 'pnl' | 'pnlPct'>) => void;
  removePosition: (userId: string, id: string) => void;
  updatePrices: (userId: string, prices: Record<string, number>) => void;

  // Watchlist
  addToWatchlist: (userId: string, symbol: string) => void;
  removeFromWatchlist: (userId: string, symbol: string) => void;

  // Alerts
  addAlert: (userId: string, alert: Omit<Alert, 'id' | 'triggered' | 'createdAt'>) => void;
  removeAlert: (userId: string, id: string) => void;
  toggleAlert: (userId: string, id: string) => void;

  // Strategies
  saveStrategy: (userId: string, strategy: Omit<Strategy, 'id' | 'createdAt'>) => void;
  removeStrategy: (userId: string, id: string) => void;
}

function getUserData(users: Record<string, PerUserData>, userId: string): PerUserData {
  return users[userId] ?? defaultUserData();
}

export const useUserDataStore = create<UserDataStore>()(
  persist(
    (set, get) => ({
      users: {},

      ensureUser: (userId) =>
        set((state) => {
          if (state.users[userId]) return state;
          return { users: { ...state.users, [userId]: defaultUserData() } };
        }),

      addPosition: (userId, position) =>
        set((state) => {
          const data = getUserData(state.users, userId);
          const value = position.quantity * position.currentPrice;
          const pnl = (position.currentPrice - position.avgPrice) * position.quantity;
          const pnlPct = ((position.currentPrice - position.avgPrice) / position.avgPrice) * 100;
          const newPos: PortfolioPosition = { ...position, id: generateId(), value, pnl, pnlPct };
          const positions = [...data.portfolio.positions, newPos];
          const totalValue = positions.reduce((s, p) => s + p.value, 0) + data.portfolio.cashBalance;
          const totalCost = positions.reduce((s, p) => s + p.avgPrice * p.quantity, 0);
          return {
            users: {
              ...state.users,
              [userId]: {
                ...data,
                portfolio: { ...data.portfolio, positions, totalValue, totalCost, totalPnl: totalValue - totalCost, totalPnlPct: totalCost > 0 ? ((totalValue - totalCost) / totalCost) * 100 : 0 },
              },
            },
          };
        }),

      removePosition: (userId, id) =>
        set((state) => {
          const data = getUserData(state.users, userId);
          const positions = data.portfolio.positions.filter((p) => p.id !== id);
          const totalValue = positions.reduce((s, p) => s + p.value, 0) + data.portfolio.cashBalance;
          const totalCost = positions.reduce((s, p) => s + p.avgPrice * p.quantity, 0);
          return {
            users: {
              ...state.users,
              [userId]: {
                ...data,
                portfolio: { ...data.portfolio, positions, totalValue, totalCost, totalPnl: totalValue - totalCost, totalPnlPct: totalCost > 0 ? ((totalValue - totalCost) / totalCost) * 100 : 0 },
              },
            },
          };
        }),

      updatePrices: (userId, prices) =>
        set((state) => {
          const data = getUserData(state.users, userId);
          const positions = data.portfolio.positions.map((p) => {
            const currentPrice = prices[p.symbol] ?? p.currentPrice;
            const value = p.quantity * currentPrice;
            const pnl = (currentPrice - p.avgPrice) * p.quantity;
            const pnlPct = ((currentPrice - p.avgPrice) / p.avgPrice) * 100;
            return { ...p, currentPrice, value, pnl, pnlPct };
          });
          const totalValue = positions.reduce((s, p) => s + p.value, 0) + data.portfolio.cashBalance;
          const totalCost = positions.reduce((s, p) => s + p.avgPrice * p.quantity, 0);
          return {
            users: {
              ...state.users,
              [userId]: {
                ...data,
                portfolio: { ...data.portfolio, positions, totalValue, totalCost, totalPnl: totalValue - totalCost, totalPnlPct: totalCost > 0 ? ((totalValue - totalCost) / totalCost) * 100 : 0 },
              },
            },
          };
        }),

      addToWatchlist: (userId, symbol) =>
        set((state) => {
          const data = getUserData(state.users, userId);
          if (data.watchlist.includes(symbol)) return state;
          return { users: { ...state.users, [userId]: { ...data, watchlist: [...data.watchlist, symbol] } } };
        }),

      removeFromWatchlist: (userId, symbol) =>
        set((state) => {
          const data = getUserData(state.users, userId);
          return { users: { ...state.users, [userId]: { ...data, watchlist: data.watchlist.filter((s) => s !== symbol) } } };
        }),

      addAlert: (userId, alert) =>
        set((state) => {
          const data = getUserData(state.users, userId);
          const newAlert: Alert = { ...alert, id: generateId(), triggered: false, createdAt: new Date().toISOString() };
          return { users: { ...state.users, [userId]: { ...data, alerts: [...data.alerts, newAlert] } } };
        }),

      removeAlert: (userId, id) =>
        set((state) => {
          const data = getUserData(state.users, userId);
          return { users: { ...state.users, [userId]: { ...data, alerts: data.alerts.filter((a) => a.id !== id) } } };
        }),

      toggleAlert: (userId, id) =>
        set((state) => {
          const data = getUserData(state.users, userId);
          return { users: { ...state.users, [userId]: { ...data, alerts: data.alerts.map((a) => a.id === id ? { ...a, active: !a.active } : a) } } };
        }),

      saveStrategy: (userId, strategy) =>
        set((state) => {
          const data = getUserData(state.users, userId);
          const newStrategy: Strategy = { ...strategy, id: generateId(), createdAt: new Date().toISOString() };
          return { users: { ...state.users, [userId]: { ...data, strategies: [...data.strategies, newStrategy] } } };
        }),

      removeStrategy: (userId, id) =>
        set((state) => {
          const data = getUserData(state.users, userId);
          return { users: { ...state.users, [userId]: { ...data, strategies: data.strategies.filter((s) => s.id !== id) } } };
        }),
    }),
    { name: 'nexus-user-data-store' }
  )
);

// ── Convenience hook ──────────────────────────────────────────────────────────
// Provides the current user's data + bound actions (no userId arg needed at call site)

export function useUserData() {
  const user = useAuthStore((s) => s.user);
  const userId = user?.id ?? 'anonymous';

  const store = useUserDataStore();
  const raw = store.users[userId] ?? defaultUserData();

  return {
    userId,
    portfolio: raw.portfolio,
    alerts: raw.alerts,
    watchlist: raw.watchlist,
    strategies: raw.strategies,
    ensureInit: () => store.ensureUser(userId),
    addPosition: (pos: Parameters<UserDataStore['addPosition']>[1]) => store.addPosition(userId, pos),
    removePosition: (id: string) => store.removePosition(userId, id),
    updatePrices: (prices: Record<string, number>) => store.updatePrices(userId, prices),
    addToWatchlist: (symbol: string) => store.addToWatchlist(userId, symbol),
    removeFromWatchlist: (symbol: string) => store.removeFromWatchlist(userId, symbol),
    addAlert: (alert: Parameters<UserDataStore['addAlert']>[1]) => store.addAlert(userId, alert),
    removeAlert: (id: string) => store.removeAlert(userId, id),
    toggleAlert: (id: string) => store.toggleAlert(userId, id),
    saveStrategy: (strategy: Parameters<UserDataStore['saveStrategy']>[1]) => store.saveStrategy(userId, strategy),
    removeStrategy: (id: string) => store.removeStrategy(userId, id),
  };
}

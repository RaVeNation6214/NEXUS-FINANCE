import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  plan: 'free' | 'pro' | 'enterprise';
  joinedAt: string;
  preferences: {
    theme: 'dark' | 'light';
    currency: string;
    notifications: boolean;
    riskLevel: 'conservative' | 'moderate' | 'aggressive';
  };
}

// Deterministic stable ID from email (same email always → same ID)
function stableId(email: string): string {
  let hash = 0;
  for (let i = 0; i < email.length; i++) {
    hash = ((hash << 5) - hash) + email.charCodeAt(i);
    hash |= 0;
  }
  return 'u_' + Math.abs(hash).toString(36);
}

const DEMO_USER: User = {
  id: 'demo-1',
  name: 'Alex Johnson',
  email: 'demo@nexus.finance',
  plan: 'pro',
  joinedAt: '2024-01-15',
  preferences: {
    theme: 'dark',
    currency: 'USD',
    notifications: true,
    riskLevel: 'moderate',
  },
};

interface AuthStore {
  user: User | null;
  isAuthenticated: boolean;
  // Persisted registry so returning users keep same ID + name
  registry: Record<string, User>;
  login: (email: string, password: string) => { success: boolean; error?: string };
  register: (name: string, email: string, password: string) => { success: boolean; error?: string };
  logout: () => void;
  updatePreferences: (prefs: Partial<User['preferences']>) => void;
  updateProfile: (data: Partial<Pick<User, 'name' | 'email'>>) => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      registry: {},

      login: (email, password) => {
        if (email === 'demo@nexus.finance' && password === 'demo123') {
          set({ user: DEMO_USER, isAuthenticated: true });
          return { success: true };
        }
        if (email && password.length >= 6) {
          // Reuse existing registered user data if available
          const existing = get().registry[email];
          const user: User = existing ?? {
            id: stableId(email),
            name: email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
            email,
            plan: 'free',
            joinedAt: new Date().toISOString().split('T')[0],
            preferences: { theme: 'dark', currency: 'USD', notifications: true, riskLevel: 'moderate' },
          };
          set({ user, isAuthenticated: true });
          return { success: true };
        }
        return { success: false, error: 'Invalid email or password.' };
      },

      register: (name, email, password) => {
        if (!name || !email || password.length < 6) {
          return { success: false, error: 'All fields required. Password min 6 chars.' };
        }
        const existing = get().registry[email];
        if (existing) {
          // Email already registered — just log in
          set({ user: existing, isAuthenticated: true });
          return { success: true };
        }
        const user: User = {
          id: stableId(email),
          name,
          email,
          plan: 'free',
          joinedAt: new Date().toISOString().split('T')[0],
          preferences: { theme: 'dark', currency: 'USD', notifications: true, riskLevel: 'moderate' },
        };
        set(state => ({
          user,
          isAuthenticated: true,
          registry: { ...state.registry, [email]: user },
        }));
        return { success: true };
      },

      logout: () => set({ user: null, isAuthenticated: false }),

      updatePreferences: (prefs) =>
        set(state => ({
          user: state.user ? { ...state.user, preferences: { ...state.user.preferences, ...prefs } } : null,
        })),

      updateProfile: (data) =>
        set(state => ({
          user: state.user ? { ...state.user, ...data } : null,
        })),
    }),
    { name: 'nexus-auth-store' }
  )
);

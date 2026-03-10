'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell, Plus, Trash2, BellOff, BellRing, TrendingUp, TrendingDown,
  ArrowUpRight, ArrowDownRight, Activity, CheckCircle, AlertCircle, Clock,
} from 'lucide-react';
import { useUserData } from '@/lib/user-data-store';
import { Alert } from '@/types';
import { MARKET_ASSETS } from '@/lib/mock-data';
import { formatCurrency, formatPercent, cn } from '@/lib/utils';
import toast from 'react-hot-toast';
import BarChartComponent from '@/components/charts/BarChart';
import StatCard from '@/components/ui/StatCard';

const RECENT_NOTIFICATIONS = [
  { id: '1', symbol: 'NVDA', message: 'NVDA crossed below $140 threshold', time: '2 min ago', type: 'down' },
  { id: '2', symbol: 'BTC-USD', message: 'Bitcoin approached $70K resistance', time: '15 min ago', type: 'up' },
  { id: '3', symbol: 'AAPL', message: 'AAPL RSI entered overbought territory', time: '1 hr ago', type: 'neutral' },
  { id: '4', symbol: 'SPY', message: 'S&P 500 reached new 52-week high', time: '3 hr ago', type: 'up' },
];

function AddAlertModal({ onClose, onAdd }: { onClose: () => void; onAdd: (a: any) => void }) {
  const [form, setForm] = useState({ symbol: '', condition: 'above' as Alert['condition'], threshold: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.symbol || !form.threshold) { toast.error('Fill all fields'); return; }
    onAdd({ symbol: form.symbol.toUpperCase(), condition: form.condition, threshold: parseFloat(form.threshold), active: true });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="nexus-card p-6 w-80 border border-nexus-border-light"
      >
        <div className="flex items-center gap-2 mb-5">
          <BellRing className="w-5 h-5 text-nexus-primary" />
          <h3 className="text-base font-bold text-nexus-text">Create Alert</h3>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs text-nexus-text-muted mb-1 block">Symbol</label>
            <select
              value={form.symbol}
              onChange={e => setForm(p => ({ ...p, symbol: e.target.value }))}
              className="w-full h-9 px-3 text-sm bg-nexus-bg border border-nexus-border rounded-xl text-nexus-text focus:outline-none focus:border-nexus-primary/50"
            >
              <option value="">Select asset...</option>
              {MARKET_ASSETS.map(a => (
                <option key={a.symbol} value={a.symbol}>{a.symbol} – {a.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-nexus-text-muted mb-1 block">Condition</label>
            <select
              value={form.condition}
              onChange={e => setForm(p => ({ ...p, condition: e.target.value as Alert['condition'] }))}
              className="w-full h-9 px-3 text-sm bg-nexus-bg border border-nexus-border rounded-xl text-nexus-text focus:outline-none focus:border-nexus-primary/50"
            >
              <option value="above">Price above</option>
              <option value="below">Price below</option>
              <option value="crosses_up">Crosses up</option>
              <option value="crosses_down">Crosses down</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-nexus-text-muted mb-1 block">Threshold ($)</label>
            <input
              type="number"
              value={form.threshold}
              onChange={e => setForm(p => ({ ...p, threshold: e.target.value }))}
              placeholder="e.g. 50000"
              className="w-full h-9 px-3 text-sm bg-nexus-bg border border-nexus-border rounded-xl text-nexus-text placeholder:text-nexus-text-dim focus:outline-none focus:border-nexus-primary/50"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 h-9 rounded-xl bg-nexus-border text-nexus-text-muted text-sm hover:bg-nexus-border-light transition-colors">
              Cancel
            </button>
            <button type="submit" className="flex-1 h-9 rounded-xl bg-nexus-primary/20 text-nexus-primary border border-nexus-primary/30 text-sm hover:bg-nexus-primary/30 transition-colors font-medium">
              Create Alert
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

export default function AlertsPage() {
  const { alerts, addAlert, removeAlert, toggleAlert } = useUserData();
  const [showModal, setShowModal] = useState(false);
  const activeAlerts = alerts.filter(a => a.active);
  const inactiveAlerts = alerts.filter(a => !a.active);

  const conditionLabel = (condition: Alert['condition']) => {
    const map = { above: 'Price >', below: 'Price <', crosses_up: 'Crosses ↑', crosses_down: 'Crosses ↓' };
    return map[condition];
  };

  const getAlertAsset = (symbol: string) => MARKET_ASSETS.find(a => a.symbol === symbol);

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <AnimatePresence>
        {showModal && (
          <AddAlertModal
            onClose={() => setShowModal(false)}
            onAdd={(a) => { addAlert(a); toast.success(`Alert created for ${a.symbol}`); }}
          />
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-nexus-text">Price Alerts</h1>
          <p className="text-sm text-nexus-text-dim mt-1">{activeAlerts.length} active alerts</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-nexus-primary/20 text-nexus-primary border border-nexus-primary/30 rounded-xl text-sm font-medium hover:bg-nexus-primary/30 transition-all"
        >
          <Plus className="w-4 h-4" /> New Alert
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard title="Active Alerts" value={String(activeAlerts.length)} changeType="neutral" icon={Bell} subtitle="Monitoring" delay={0} />
        <StatCard title="Triggered Today" value="2" change="1 action taken" changeType="up" icon={CheckCircle} delay={0.05} />
        <StatCard title="Paused" value={String(inactiveAlerts.length)} icon={BellOff} subtitle="Disabled" delay={0.1} />
        <StatCard title="Total Alerts" value={String(alerts.length)} icon={Activity} subtitle="All time" delay={0.15} />
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-3 gap-6">
        {/* Alert List */}
        <div className="col-span-2 space-y-4">
          {/* Active */}
          <div className="nexus-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <BellRing className="w-4 h-4 text-nexus-up" />
              <h2 className="text-sm font-bold text-nexus-text">Active Alerts ({activeAlerts.length})</h2>
            </div>
            <div className="space-y-3">
              {activeAlerts.map((alert, i) => {
                const asset = getAlertAsset(alert.symbol);
                const isTriggered = asset && (
                  (alert.condition === 'above' && asset.price > alert.threshold) ||
                  (alert.condition === 'below' && asset.price < alert.threshold)
                );
                return (
                  <motion.div
                    key={alert.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.06 }}
                    className={cn(
                      'flex items-center gap-4 p-4 rounded-xl border transition-all group',
                      isTriggered
                        ? 'bg-nexus-up/5 border-nexus-up/20'
                        : 'bg-nexus-bg border-nexus-border hover:border-nexus-border-light'
                    )}
                  >
                    <div className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
                      isTriggered ? 'bg-nexus-up/20 border border-nexus-up/30' : 'bg-nexus-primary/10 border border-nexus-primary/20'
                    )}>
                      {isTriggered
                        ? <CheckCircle className="w-5 h-5 text-nexus-up" />
                        : <Bell className="w-5 h-5 text-nexus-primary" />
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-nexus-text">{alert.symbol}</span>
                        {isTriggered && (
                          <span className="text-[10px] bg-nexus-up/20 text-nexus-up px-1.5 py-0.5 rounded-full font-bold animate-pulse">
                            TRIGGERED
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-nexus-text-muted mt-0.5">
                        {conditionLabel(alert.condition)} ${alert.threshold.toLocaleString()}
                        {asset && <span className="ml-2 text-nexus-text-dim">• Current: ${asset.price.toLocaleString()}</span>}
                      </p>
                    </div>
                    {asset && (
                      <div className="text-right flex-shrink-0">
                        <p className="text-sm font-bold font-mono text-nexus-text">{formatCurrency(asset.price)}</p>
                        <span className={asset.changePct >= 0 ? 'nexus-badge-up text-[11px]' : 'nexus-badge-down text-[11px]'}>
                          {formatPercent(asset.changePct)}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => { toggleAlert(alert.id); toast.success('Alert paused'); }}
                        className="p-1.5 rounded-lg hover:bg-nexus-border text-nexus-text-dim hover:text-nexus-text transition-colors"
                        title="Pause"
                      >
                        <BellOff className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => { removeAlert(alert.id); toast.success('Alert removed'); }}
                        className="p-1.5 rounded-lg hover:bg-nexus-down/20 text-nexus-text-dim hover:text-nexus-down transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
              {activeAlerts.length === 0 && (
                <div className="text-center py-8 text-nexus-text-dim">
                  <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No active alerts. Create one!</p>
                </div>
              )}
            </div>
          </div>

          {/* Paused Alerts */}
          {inactiveAlerts.length > 0 && (
            <div className="nexus-card p-5">
              <div className="flex items-center gap-2 mb-4">
                <BellOff className="w-4 h-4 text-nexus-text-dim" />
                <h2 className="text-sm font-bold text-nexus-text">Paused Alerts ({inactiveAlerts.length})</h2>
              </div>
              <div className="space-y-2">
                {inactiveAlerts.map((alert) => {
                  const asset = getAlertAsset(alert.symbol);
                  return (
                    <div key={alert.id} className="flex items-center gap-4 p-3 rounded-xl bg-nexus-bg border border-nexus-border opacity-60 group hover:opacity-80 transition-all">
                      <BellOff className="w-4 h-4 text-nexus-text-dim flex-shrink-0" />
                      <div className="flex-1">
                        <span className="text-sm font-medium text-nexus-text-muted">{alert.symbol}</span>
                        <span className="text-xs text-nexus-text-dim ml-2">{conditionLabel(alert.condition)} ${alert.threshold.toLocaleString()}</span>
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => { toggleAlert(alert.id); toast.success('Alert reactivated'); }} className="p-1.5 rounded-lg hover:bg-nexus-up/20 text-nexus-text-dim hover:text-nexus-up transition-colors">
                          <Bell className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => removeAlert(alert.id)} className="p-1.5 rounded-lg hover:bg-nexus-down/20 text-nexus-text-dim hover:text-nexus-down transition-colors">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Panel */}
        <div className="space-y-4">
          {/* Recent Notifications */}
          <div className="nexus-card p-5">
            <h3 className="text-sm font-bold text-nexus-text mb-4">Recent Notifications</h3>
            <div className="space-y-3">
              {RECENT_NOTIFICATIONS.map((n, i) => (
                <motion.div
                  key={n.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.08 }}
                  className="flex gap-3 p-3 rounded-xl hover:bg-nexus-border/30 transition-colors"
                >
                  <div className={cn(
                    'w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0',
                    n.type === 'up' ? 'bg-nexus-up/20' : n.type === 'down' ? 'bg-nexus-down/20' : 'bg-nexus-primary/20'
                  )}>
                    {n.type === 'up' ? (
                      <TrendingUp className="w-4 h-4 text-nexus-up" />
                    ) : n.type === 'down' ? (
                      <TrendingDown className="w-4 h-4 text-nexus-down" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-nexus-primary" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-nexus-text truncate">{n.message}</p>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3 text-nexus-text-dim" />
                      <span className="text-[11px] text-nexus-text-dim">{n.time}</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Market Watch */}
          <div className="nexus-card p-5">
            <h3 className="text-sm font-bold text-nexus-text mb-4">Watchlist Prices</h3>
            <div className="space-y-2">
              {MARKET_ASSETS.slice(0, 8).map(asset => (
                <div key={asset.symbol} className="flex items-center justify-between py-1.5">
                  <div className="flex items-center gap-2">
                    {asset.changePct >= 0
                      ? <ArrowUpRight className="w-3.5 h-3.5 text-nexus-up" />
                      : <ArrowDownRight className="w-3.5 h-3.5 text-nexus-down" />
                    }
                    <span className="text-xs font-medium text-nexus-text">{asset.symbol.split('/')[0].split('-')[0]}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono font-bold text-nexus-text">{formatCurrency(asset.price)}</span>
                    <span className={cn('text-[11px] ml-2', asset.changePct >= 0 ? 'text-nexus-up' : 'text-nexus-down')}>
                      {formatPercent(asset.changePct)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Alert Distribution */}
          <div className="nexus-card p-5">
            <h3 className="text-sm font-bold text-nexus-text mb-4">Alert Coverage</h3>
            <div className="space-y-2">
              {[
                { label: 'Stocks', count: alerts.filter(a => MARKET_ASSETS.find(m => m.symbol === a.symbol && m.type === 'stock')).length },
                { label: 'Crypto', count: alerts.filter(a => MARKET_ASSETS.find(m => m.symbol === a.symbol && m.type === 'crypto')).length },
                { label: 'Forex', count: 0 },
                { label: 'Commodities', count: 0 },
              ].map(item => (
                <div key={item.label} className="flex items-center gap-3">
                  <span className="text-xs text-nexus-text-muted w-20">{item.label}</span>
                  <div className="flex-1 h-2 bg-nexus-border rounded-full overflow-hidden">
                    <div
                      className="h-full bg-nexus-primary rounded-full"
                      style={{ width: item.count > 0 ? `${(item.count / alerts.length) * 100}%` : '0%' }}
                    />
                  </div>
                  <span className="text-xs text-nexus-text w-4 text-right">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

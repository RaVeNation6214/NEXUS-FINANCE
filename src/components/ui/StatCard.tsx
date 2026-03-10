'use client';

import { motion } from 'framer-motion';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string;
  change?: string;
  changeType?: 'up' | 'down' | 'neutral';
  icon?: LucideIcon;
  iconColor?: string;
  subtitle?: string;
  sparkline?: number[];
  className?: string;
  delay?: number;
}

export default function StatCard({
  title, value, change, changeType = 'neutral', icon: Icon, iconColor,
  subtitle, sparkline, className, delay = 0,
}: StatCardProps) {
  const isUp = changeType === 'up';
  const isDown = changeType === 'down';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className={cn(
        'nexus-card p-5 hover:border-nexus-border-light transition-all duration-300 group',
        className
      )}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <p className="text-xs text-nexus-text-dim uppercase tracking-wider font-medium mb-1">{title}</p>
          <p className="text-2xl font-bold text-nexus-text truncate">{value}</p>
        </div>
        {Icon && (
          <div className={cn(
            'flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center',
            iconColor || 'bg-nexus-primary/10 border border-nexus-primary/20'
          )}>
            <Icon className={cn('w-5 h-5', iconColor ? 'text-current' : 'text-nexus-primary')} />
          </div>
        )}
      </div>

      {(change || subtitle) && (
        <div className="flex items-center gap-2">
          {change && (
            <div className={cn(
              'flex items-center gap-1 text-xs font-medium',
              isUp ? 'text-nexus-up' : isDown ? 'text-nexus-down' : 'text-nexus-text-muted'
            )}>
              {isUp && <TrendingUp className="w-3 h-3" />}
              {isDown && <TrendingDown className="w-3 h-3" />}
              <span>{change}</span>
            </div>
          )}
          {subtitle && (
            <span className="text-xs text-nexus-text-dim">{subtitle}</span>
          )}
        </div>
      )}

      {sparkline && sparkline.length > 0 && (
        <div className="mt-3 h-10 flex items-end gap-px">
          {sparkline.map((val, i) => {
            const max = Math.max(...sparkline);
            const min = Math.min(...sparkline);
            const range = max - min || 1;
            const height = ((val - min) / range) * 100;
            const isPositive = val >= sparkline[0];
            return (
              <div
                key={i}
                className={cn(
                  'flex-1 rounded-sm transition-all',
                  isPositive ? 'bg-nexus-up/40' : 'bg-nexus-down/40'
                )}
                style={{ height: `${Math.max(height, 10)}%` }}
              />
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

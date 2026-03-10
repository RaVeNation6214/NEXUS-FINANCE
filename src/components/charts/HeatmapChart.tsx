'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface HeatmapItem {
  symbol: string;
  name: string;
  changePct: number;
  value?: number;
  weight?: number;
}

interface Props {
  data: HeatmapItem[];
  title?: string;
}

function getHeatColor(changePct: number): string {
  const intensity = Math.min(Math.abs(changePct) / 5, 1);
  if (changePct >= 0) {
    const r = Math.floor(0 * (1 - intensity) + 0 * intensity);
    const g = Math.floor(255 * intensity);
    const b = Math.floor(136 * intensity);
    return `rgb(${r},${g},${b})`;
  } else {
    const r = Math.floor(255 * intensity);
    const g = Math.floor(51 * intensity);
    const b = Math.floor(102 * intensity);
    return `rgb(${r},${g},${b})`;
  }
}

function getTextColor(changePct: number): string {
  return Math.abs(changePct) > 1.5 ? '#ffffff' : '#e2e8f0';
}

export default function HeatmapChart({ data, title }: Props) {
  const sorted = [...data].sort((a, b) => (b.weight || 1) - (a.weight || 1));

  return (
    <div>
      {title && <p className="text-sm font-medium text-nexus-text-muted mb-3">{title}</p>}
      <div className="grid gap-1" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))' }}>
        {sorted.map((item, i) => {
          const bgColor = getHeatColor(item.changePct);
          const textColor = getTextColor(item.changePct);
          return (
            <motion.div
              key={item.symbol}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.02 }}
              whileHover={{ scale: 1.05, zIndex: 10 }}
              className="relative rounded-lg p-2 cursor-pointer border border-white/5 flex flex-col items-center justify-center"
              style={{
                background: bgColor,
                minHeight: 60,
                opacity: 0.85,
              }}
              title={`${item.name}: ${item.changePct >= 0 ? '+' : ''}${item.changePct.toFixed(2)}%`}
            >
              <span className="text-xs font-bold" style={{ color: textColor }}>{item.symbol}</span>
              <span
                className="text-xs font-medium mt-0.5"
                style={{ color: textColor, opacity: 0.9 }}
              >
                {item.changePct >= 0 ? '+' : ''}{item.changePct.toFixed(2)}%
              </span>
            </motion.div>
          );
        })}
      </div>
      <div className="flex items-center justify-between mt-3 text-xs text-nexus-text-dim">
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-sm" style={{ background: '#ff3366' }} />
          <span>Strong Down</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-sm bg-nexus-border" />
          <span>Neutral</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-sm" style={{ background: '#00ff88' }} />
          <span>Strong Up</span>
        </div>
      </div>
    </div>
  );
}

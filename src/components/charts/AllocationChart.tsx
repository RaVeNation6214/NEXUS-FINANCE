'use client';

import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { formatCurrency, formatPercent } from '@/lib/utils';

interface Slice {
  name: string;
  value: number;
  color?: string;
}

const COLORS = ['#00d4ff', '#7c3aed', '#00ff88', '#f59e0b', '#ff3366', '#06b6d4', '#8b5cf6', '#10b981'];

const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="bg-nexus-card border border-nexus-border rounded-xl p-3 shadow-xl">
      <p className="text-sm font-medium text-nexus-text">{item.name}</p>
      <p className="text-xs text-nexus-text-muted mt-1">Value: <span className="text-nexus-text font-bold">{formatCurrency(item.value)}</span></p>
      <p className="text-xs text-nexus-text-muted">Share: <span className="text-nexus-primary font-bold">{item.payload.pct?.toFixed(1)}%</span></p>
    </div>
  );
};

interface Props {
  data: Slice[];
  showLegend?: boolean;
  height?: number;
  innerRadius?: number;
}

export default function AllocationChart({ data, showLegend = true, height = 240, innerRadius = 60 }: Props) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const enriched = data.map((d, i) => ({
    ...d,
    pct: (d.value / total) * 100,
    color: d.color || COLORS[i % COLORS.length],
  }));

  return (
    <div className="flex items-center gap-4">
      <ResponsiveContainer width={height} height={height}>
        <PieChart>
          <Pie
            data={enriched}
            cx="50%"
            cy="50%"
            innerRadius={innerRadius}
            outerRadius={height / 2 - 10}
            paddingAngle={2}
            dataKey="value"
            strokeWidth={0}
          >
            {enriched.map((entry, index) => (
              <Cell key={index} fill={entry.color} opacity={0.9} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
        </PieChart>
      </ResponsiveContainer>
      {showLegend && (
        <div className="flex-1 space-y-2 min-w-0">
          {enriched.map((item, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: item.color }} />
              <span className="text-xs text-nexus-text-muted flex-1 truncate">{item.name}</span>
              <span className="text-xs font-bold text-nexus-text">{item.pct.toFixed(1)}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

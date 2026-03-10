'use client';

import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Legend,
} from 'recharts';
import { formatCurrency, formatDate } from '@/lib/utils';

interface DataPoint {
  date: string;
  value: number;
  benchmark?: number;
}

interface Props {
  data: DataPoint[];
  showBenchmark?: boolean;
  height?: number;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-nexus-card border border-nexus-border rounded-xl p-3 shadow-xl">
      <p className="text-xs text-nexus-text-dim mb-2">{label}</p>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center gap-2 text-sm">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-nexus-text-muted capitalize">{p.name}:</span>
          <span className="font-bold text-nexus-text">{formatCurrency(p.value)}</span>
        </div>
      ))}
    </div>
  );
};

export default function PortfolioLineChart({ data, showBenchmark = false, height = 280 }: Props) {
  const firstValue = data[0]?.value ?? 0;
  const lastValue = data[data.length - 1]?.value ?? 0;
  const isPositive = lastValue >= firstValue;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="portfolioGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={isPositive ? '#00ff88' : '#ff3366'} stopOpacity={0.3} />
            <stop offset="95%" stopColor={isPositive ? '#00ff88' : '#ff3366'} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="benchmarkGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.2} />
            <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" strokeOpacity={0.5} />
        <XAxis
          dataKey="date"
          tick={{ fill: '#64748b', fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
          tickFormatter={(val) => {
            const d = new Date(val);
            return `${d.toLocaleString('default', { month: 'short' })} '${d.getFullYear().toString().slice(2)}`;
          }}
        />
        <YAxis
          tick={{ fill: '#64748b', fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`}
          width={55}
        />
        <Tooltip content={<CustomTooltip />} />
        {showBenchmark && (
          <Area
            type="monotone"
            dataKey="benchmark"
            stroke="#7c3aed"
            strokeWidth={1.5}
            fill="url(#benchmarkGradient)"
            strokeDasharray="4 2"
            dot={false}
            activeDot={{ r: 4, fill: '#7c3aed' }}
          />
        )}
        <Area
          type="monotone"
          dataKey="value"
          stroke={isPositive ? '#00ff88' : '#ff3366'}
          strokeWidth={2}
          fill="url(#portfolioGradient)"
          dot={false}
          activeDot={{ r: 5, fill: isPositive ? '#00ff88' : '#ff3366', strokeWidth: 0 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

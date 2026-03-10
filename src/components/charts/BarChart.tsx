'use client';

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, ReferenceLine,
} from 'recharts';

interface DataPoint {
  name: string;
  value: number;
  color?: string;
}

interface Props {
  data: DataPoint[];
  height?: number;
  colorByValue?: boolean;
  showGrid?: boolean;
  formatValue?: (val: number) => string;
}

const CustomTooltip = ({ active, payload, label, formatValue }: any) => {
  if (!active || !payload?.length) return null;
  const val = payload[0].value;
  return (
    <div className="bg-nexus-card border border-nexus-border rounded-xl p-3 shadow-xl">
      <p className="text-xs text-nexus-text-dim mb-1">{label}</p>
      <p className={`text-sm font-bold ${val >= 0 ? 'text-nexus-up' : 'text-nexus-down'}`}>
        {formatValue ? formatValue(val) : `${val >= 0 ? '+' : ''}${val.toFixed(2)}%`}
      </p>
    </div>
  );
};

export default function BarChartComponent({ data, height = 200, colorByValue = true, showGrid = true, formatValue }: Props) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
        {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" strokeOpacity={0.5} vertical={false} />}
        <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis
          tick={{ fill: '#64748b', fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(val) => formatValue ? formatValue(val) : `${val}%`}
          width={45}
        />
        <ReferenceLine y={0} stroke="#1e2d45" strokeWidth={1} />
        <Tooltip content={(props: any) => <CustomTooltip {...props} formatValue={formatValue} />} />
        <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={40}>
          {data.map((entry, index) => (
            <Cell
              key={index}
              fill={
                entry.color ||
                (colorByValue ? (entry.value >= 0 ? '#00ff8880' : '#ff336680') : '#00d4ff80')
              }
              stroke={
                entry.color ||
                (colorByValue ? (entry.value >= 0 ? '#00ff88' : '#ff3366') : '#00d4ff')
              }
              strokeWidth={1}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

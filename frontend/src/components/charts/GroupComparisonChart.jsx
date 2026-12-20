import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatPaise } from '../../utils/money';

export function GroupComparisonChart({ data = [], height = 260 }) {
  if (!data.length) {
    return (
      <div className="h-[220px] flex items-center justify-center text-sm text-slate-400">
        No group spending data yet.
      </div>
    );
  }

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 12, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 12, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `₹${Math.round(v / 100)}`}
          />
          <Tooltip
            formatter={(value, name) => [
              formatPaise(value),
              name === 'totalPaise' ? 'Total Spend' : 'Your Share',
            ]}
            contentStyle={{
              borderRadius: 12,
              border: '1px solid #E2E8F0',
              boxShadow: '0 8px 24px rgba(11,20,38,0.08)',
              fontSize: 13,
            }}
          />
          <Bar dataKey="totalPaise" fill="#0B1426" radius={[6, 6, 0, 0]} maxBarSize={36} />
          <Bar dataKey="yourSharePaise" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

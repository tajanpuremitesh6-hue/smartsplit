import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatPaise } from '../../utils/money';

export function MonthlySpendChart({ data = [], height = 260 }) {
  if (!data.length) {
    return (
      <div className="h-[220px] flex items-center justify-center text-sm text-slate-400">
        No monthly spending data yet.
      </div>
    );
  }

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10B981" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="navyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0F1E38" stopOpacity={0.18} />
              <stop offset="95%" stopColor="#0F1E38" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="month"
            tick={{ fontSize: 12, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 12, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `₹${Math.round(v / 100000) > 0 ? `${(v / 100000).toFixed(0)}k` : Math.round(v / 100)}`}
          />
          <Tooltip
            formatter={(value, name) => [
              formatPaise(value),
              name === 'totalPaise' ? 'Group Total' : 'Your Share',
            ]}
            contentStyle={{
              borderRadius: 12,
              border: '1px solid #E2E8F0',
              boxShadow: '0 8px 24px rgba(11,20,38,0.08)',
              fontSize: 13,
            }}
          />
          <Area
            type="monotone"
            dataKey="totalPaise"
            stroke="#0F1E38"
            strokeWidth={2}
            fill="url(#navyGrad)"
          />
          <Area
            type="monotone"
            dataKey="yourSharePaise"
            stroke="#10B981"
            strokeWidth={2.5}
            fill="url(#emeraldGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

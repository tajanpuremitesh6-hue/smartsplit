import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { CATEGORY_MAP, CHART_COLORS } from '../../config/constants';
import { formatPaise } from '../../utils/money';

export function CategoryPieChart({ data = [], height = 260 }) {
  if (!data.length) {
    return (
      <div className="h-[220px] flex items-center justify-center text-sm text-slate-400">
        No category data yet.
      </div>
    );
  }

  const enriched = data.map((d, idx) => ({
    ...d,
    label: CATEGORY_MAP[d.category]?.label || d.category,
    color: CATEGORY_MAP[d.category]?.color || CHART_COLORS[idx % CHART_COLORS.length],
  }));
  const total = enriched.reduce((sum, item) => sum + item.totalPaise, 0);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={enriched}
              dataKey="totalPaise"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={62}
              outerRadius={92}
              paddingAngle={2.5}
              strokeWidth={0}
            >
              {enriched.map((entry) => (
                <Cell key={entry.category} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => formatPaise(value)}
              contentStyle={{
                borderRadius: 12,
                border: '1px solid #E2E8F0',
                boxShadow: '0 8px 24px rgba(11,20,38,0.08)',
                fontSize: 13,
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1">
        {enriched.map((item) => {
          const pct = total > 0 ? ((item.totalPaise / total) * 100).toFixed(1) : '0.0';
          return (
            <div key={item.category} className="flex items-center justify-between gap-2 text-sm">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-slate-700 truncate">{item.label}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0 tabular-nums">
                <span className="text-xs text-slate-400">{pct}%</span>
                <span className="font-semibold text-navy-900">
                  {formatPaise(item.totalPaise, { compact: true })}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

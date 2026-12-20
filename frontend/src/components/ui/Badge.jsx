import React from 'react';

const TONES = {
  slate: 'bg-slate-100 text-slate-700 border-slate-200/80',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  rose: 'bg-rose-50 text-rose-700 border-rose-200/80',
  amber: 'bg-amber-50 text-amber-700 border-amber-200/80',
  navy: 'bg-navy-900 text-white border-navy-800',
  sky: 'bg-sky-50 text-sky-700 border-sky-200/80',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
};

export function Badge({ children, tone = 'slate', className = '', dot = false }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${TONES[tone] || TONES.slate} ${className}`}
    >
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

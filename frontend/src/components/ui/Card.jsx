import React from 'react';

export function Card({ children, className = '', padding = 'p-5 sm:p-6', hover = false, ...props }) {
  return (
    <div
      className={`${hover ? 'card-interactive' : 'card-surface'} ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`flex items-start justify-between gap-4 mb-4 ${className}`}>
      <div className="min-w-0">
        <h3 className="text-base font-semibold text-navy-900 truncate">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

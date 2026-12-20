import React from 'react';

const SIZES = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
};

function getInitials(name = '?') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Avatar({ name, color = '#10B981', size = 'md', className = '' }) {
  return (
    <div
      style={{ backgroundColor: color }}
      className={`rounded-full text-white font-semibold inline-flex items-center justify-center shrink-0 select-none ring-2 ring-white ${SIZES[size] || SIZES.md} ${className}`}
      title={name}
    >
      {getInitials(name)}
    </div>
  );
}

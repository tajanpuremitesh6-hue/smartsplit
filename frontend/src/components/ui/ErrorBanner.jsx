import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export function ErrorBanner({ message, onRetry, className = '' }) {
  if (!message) return null;
  return (
    <div
      className={`rounded-xl border border-rose-200 bg-rose-50/90 px-4 py-3 flex items-center justify-between gap-3 ${className}`}
    >
      <div className="flex items-center gap-2.5 text-sm text-rose-800 min-w-0">
        <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
        <span className="truncate sm:whitespace-normal">{message}</span>
      </div>
      {onRetry && (
        <Button variant="secondary" size="xs" onClick={onRetry}>
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </Button>
      )}
    </div>
  );
}

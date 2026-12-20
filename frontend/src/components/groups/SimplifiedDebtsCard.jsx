import React from 'react';
import { ArrowRight, CheckCircle2, HandCoins } from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { formatPaise } from '../../utils/money';

export function SimplifiedDebtsCard({ transactions = [], currentUserId, onSettle }) {
  if (!transactions.length) {
    return (
      <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-6 flex items-center gap-4">
        <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <div>
          <p className="text-sm font-semibold text-emerald-900">All settled up!</p>
          <p className="text-xs text-emerald-700 mt-0.5">
            Nobody owes anything in this group right now.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {transactions.map((tx, idx) => {
        const isFromMe = String(tx.from?._id) === String(currentUserId);
        const isToMe = String(tx.to?._id) === String(currentUserId);
        return (
          <div
            key={`${tx.from?._id}-${tx.to?._id}-${idx}`}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center -space-x-2 shrink-0">
                <Avatar name={tx.from?.name} color={tx.from?.avatarColor} size="sm" />
                <Avatar name={tx.to?.name} color={tx.to?.avatarColor} size="sm" />
              </div>
              <div className="min-w-0">
                <p className="text-sm text-slate-700 flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-navy-900">
                    {isFromMe ? 'You' : tx.from?.name}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-semibold text-navy-900">
                    {isToMe ? 'You' : tx.to?.name}
                  </span>
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Suggested minimum-transaction settlement
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
              <span
                className={`text-base font-bold tabular-nums ${
                  isFromMe ? 'text-rose-600' : isToMe ? 'text-emerald-600' : 'text-navy-900'
                }`}
              >
                {formatPaise(tx.amountPaise)}
              </span>
              {onSettle && (
                <Button
                  size="xs"
                  variant={isFromMe ? 'primary' : 'secondary'}
                  onClick={() => onSettle(tx)}
                >
                  <HandCoins className="w-3.5 h-3.5" />
                  Settle
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

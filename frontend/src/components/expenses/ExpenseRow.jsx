import React from 'react';
import { Pencil, Trash2, Sparkles } from 'lucide-react';
import { CATEGORY_MAP, SPLIT_TYPE_MAP } from '../../config/constants';
import { formatPaise } from '../../utils/money';
import { formatShortDate } from '../../utils/date';
import { Badge } from '../ui/Badge';

export function ExpenseRow({ expense, currentUserId, showGroup = true, onEdit, onDelete }) {
  const cat = CATEGORY_MAP[expense.category] || CATEGORY_MAP.other;
  const payerId = String(expense.payer?._id || expense.payer);
  const isPayer = payerId === String(currentUserId);
  const myParticipant = (expense.participants || []).find(
    (p) => String(p.user?._id || p.user) === String(currentUserId)
  );
  const myShare = myParticipant?.sharePaise ?? 0;
  const myImpact = isPayer ? expense.amountPaise - myShare : -myShare;

  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50/80 transition-colors">
      <div className="flex items-center gap-3.5 min-w-0 flex-1">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${cat.bg} ${cat.text}`}
          style={{ borderColor: `${cat.color}22`, borderWidth: 1 }}
        >
          {formatShortDate(expense.date).split(' ')[0]}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <p className="text-sm font-semibold text-navy-900 truncate">{expense.title}</p>
            {expense.aiAssisted && (
              <span title="Added with AI assist" className="text-emerald-600 shrink-0">
                <Sparkles className="w-3.5 h-3.5" />
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-0.5">
            <span>
              {isPayer ? 'You paid' : `${expense.payer?.name || 'Someone'} paid`}
            </span>
            <span>•</span>
            <span>{formatShortDate(expense.date)}</span>
            {showGroup && expense.group?.name && (
              <>
                <span>•</span>
                <span className="font-medium text-slate-600 truncate max-w-[140px]">
                  {expense.group.name}
                </span>
              </>
            )}
            <Badge tone="slate" className="text-[10px] py-0 px-1.5 ml-1">
              {SPLIT_TYPE_MAP[expense.splitType]?.short || expense.splitType}
            </Badge>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        <div className="text-right tabular-nums">
          <p className="text-sm font-bold text-navy-900">{formatPaise(expense.amountPaise)}</p>
          {myParticipant || isPayer ? (
            <p
              className={`text-xs font-medium ${
                myImpact > 0
                  ? 'text-emerald-600'
                  : myImpact < 0
                  ? 'text-rose-600'
                  : 'text-slate-400'
              }`}
            >
              {myImpact > 0
                ? `you lent ${formatPaise(myImpact, { compact: true })}`
                : myImpact < 0
                ? `you owe ${formatPaise(Math.abs(myImpact), { compact: true })}`
                : 'no impact'}
            </p>
          ) : (
            <p className="text-xs text-slate-400">not involved</p>
          )}
        </div>

        {(onEdit || onDelete) && (
          <div className="flex items-center gap-1">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(expense)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-navy-900 hover:bg-slate-100 transition-colors"
                aria-label="Edit expense"
              >
                <Pencil className="w-4 h-4" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(expense)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                aria-label="Delete expense"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

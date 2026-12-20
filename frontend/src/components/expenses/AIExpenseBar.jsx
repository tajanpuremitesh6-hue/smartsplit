import React, { useState } from 'react';
import { Sparkles, ArrowRight, Check, X, AlertCircle } from 'lucide-react';
import { aiService } from '../../services/aiService';
import { useToast } from '../../context/ToastContext';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { CATEGORY_MAP, SPLIT_TYPE_MAP } from '../../config/constants';
import { formatPaise } from '../../utils/money';
import { extractErrorMessage } from '../../utils/error';

export function AIExpenseBar({ groups = [], defaultGroupId = '', onConfirmDraft }) {
  const toast = useToast();
  const [text, setText] = useState('');
  const [groupId, setGroupId] = useState(defaultGroupId || groups[0]?._id || '');
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState(null);

  const effectiveGroupId = groupId || defaultGroupId || groups[0]?._id || '';

  const handleParse = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (!effectiveGroupId) {
      setError('Create or select a group first so AI can map members.');
      return;
    }

    setParsing(true);
    setError('');
    setDraft(null);
    try {
      const data = await aiService.parseExpense({
        text: text.trim(),
        groupId: effectiveGroupId,
      });
      setDraft({ ...data.draft, groupId: effectiveGroupId });
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not parse expense with AI.'));
    } finally {
      setParsing(false);
    }
  };

  const handleApprove = () => {
    if (!draft) return;
    onConfirmDraft(draft);
    setDraft(null);
    setText('');
    toast.info('Review and click Save Expense to finalize.');
  };

  return (
    <div className="rounded-2xl bg-gradient-to-br from-navy-900 via-navy-800 to-navy-900 p-5 text-white shadow-card border border-navy-700/80">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">AI Quick Expense Entry</h3>
            <p className="text-xs text-slate-400">
              Describe an expense naturally — you always review &amp; confirm before saving.
            </p>
          </div>
        </div>

        {groups.length > 0 && (
          <select
            value={effectiveGroupId}
            onChange={(e) => setGroupId(e.target.value)}
            className="rounded-lg bg-navy-800 border border-navy-600 text-xs text-slate-200 px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            {groups.map((g) => (
              <option key={g._id} value={g._id}>
                {g.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <form onSubmit={handleParse} className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError('');
          }}
          placeholder='e.g. "Paid ₹2,400 for dinner at Toit, split equally among everyone"'
          className="flex-1 rounded-xl bg-navy-950/70 border border-navy-700 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
        />
        <Button type="submit" loading={parsing} disabled={!text.trim() || !groups.length}>
          Parse with AI
          <ArrowRight className="w-4 h-4" />
        </Button>
      </form>

      {error && (
        <div className="mt-3 flex items-center gap-2 text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {draft && (
        <div className="mt-4 rounded-xl bg-white text-slate-900 p-4 border border-emerald-200 animate-fade-in-up">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <Badge tone="emerald" dot>
                AI Draft — Confirmation Required
              </Badge>
              <h4 className="text-base font-bold text-navy-900 mt-1.5">{draft.title}</h4>
              {draft.description && (
                <p className="text-xs text-slate-500 mt-0.5">{draft.description}</p>
              )}
            </div>
            <p className="text-lg font-extrabold text-emerald-700 tabular-nums shrink-0">
              {formatPaise(draft.amountPaise)}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 text-xs text-slate-600 mb-4">
            <Badge tone="slate">
              {CATEGORY_MAP[draft.category]?.label || draft.category}
            </Badge>
            <Badge tone="sky">
              {SPLIT_TYPE_MAP[draft.splitType]?.label || draft.splitType} split
            </Badge>
            {draft.payerName && <Badge tone="navy">Paid by {draft.payerName}</Badge>}
            {draft.date && <Badge tone="slate">{draft.date}</Badge>}
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" size="xs" onClick={() => setDraft(null)}>
              <X className="w-3.5 h-3.5" />
              Discard
            </Button>
            <Button size="xs" onClick={handleApprove}>
              <Check className="w-3.5 h-3.5" />
              Review &amp; Edit to Save
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

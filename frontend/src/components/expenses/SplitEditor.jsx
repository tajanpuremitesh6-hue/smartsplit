import React from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { SPLIT_TYPES } from '../../config/constants';
import { formatPaise, parsePercentToBps, parseRupeesToPaise } from '../../utils/money';

export function SplitEditor({
  members = [],
  amountPaise,
  splitType,
  onSplitTypeChange,
  participants,
  onParticipantsChange,
  preview,
}) {
  const selectedSet = new Set(participants.map((p) => String(p.user)));

  const toggleMember = (userId) => {
    const id = String(userId);
    if (selectedSet.has(id)) {
      if (participants.length === 1) return; // Keep at least 1 participant
      onParticipantsChange(participants.filter((p) => String(p.user) !== id));
    } else {
      onParticipantsChange([
        ...participants,
        { user: id, amountText: '', percentText: '', weightText: '1' },
      ]);
    }
  };

  const selectAll = () => {
    onParticipantsChange(
      members.map((m) => {
        const id = String(m.user?._id || m.user);
        const existing = participants.find((p) => String(p.user) === id);
        return existing || { user: id, amountText: '', percentText: '', weightText: '1' };
      })
    );
  };

  const updateField = (userId, field, value) => {
    onParticipantsChange(
      participants.map((p) =>
        String(p.user) === String(userId) ? { ...p, [field]: value } : p
      )
    );
  };

  const fillEvenPercentages = () => {
    const n = participants.length;
    if (n === 0) return;
    const baseBps = Math.floor(10000 / n);
    const rem = 10000 % n;
    onParticipantsChange(
      participants.map((p, idx) => {
        const bps = baseBps + (idx < rem ? 1 : 0);
        return { ...p, percentText: (bps / 100).toFixed(bps % 100 === 0 ? 0 : 2) };
      })
    );
  };

  const shareByUser = Object.fromEntries(
    (preview?.shares || []).map((s) => [String(s.user), s.sharePaise])
  );

  return (
    <div className="space-y-4">
      {/* Split type tabs */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-slate-700">Split method</label>
          {splitType === 'percentage' && participants.length > 0 && (
            <button
              type="button"
              onClick={fillEvenPercentages}
              className="text-xs font-medium text-emerald-600 hover:text-emerald-700"
            >
              Auto-balance %
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-xl">
          {SPLIT_TYPES.map((st) => {
            const active = splitType === st.value;
            return (
              <button
                key={st.value}
                type="button"
                onClick={() => onSplitTypeChange(st.value)}
                className={`px-2.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                  active
                    ? 'bg-navy-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-navy-900 hover:bg-white/60'
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-slate-500 mt-1.5">
          {SPLIT_TYPES.find((s) => s.value === splitType)?.description}
        </p>
      </div>

      {/* Participant list */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Participants ({participants.length}/{members.length})
          </span>
          {participants.length < members.length && (
            <button
              type="button"
              onClick={selectAll}
              className="text-xs font-medium text-emerald-600 hover:text-emerald-700"
            >
              Select all
            </button>
          )}
        </div>

        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden bg-white">
          {members.map((m) => {
            const u = m.user || {};
            const id = String(u._id || m.user);
            const checked = selectedSet.has(id);
            const p = participants.find((item) => String(item.user) === id);
            const resolvedShare = shareByUser[id] ?? 0;

            return (
              <div
                key={id}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors ${
                  checked ? 'bg-white' : 'bg-slate-50/70 opacity-70'
                }`}
              >
                <label className="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleMember(id)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="text-sm font-medium text-navy-900 truncate">{u.name}</span>
                </label>

                {checked && (
                  <div className="flex items-center gap-2.5 shrink-0">
                    {splitType === 'exact' && (
                      <div className="relative w-28">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                          ₹
                        </span>
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="0.00"
                          value={p?.amountText ?? ''}
                          onChange={(e) => updateField(id, 'amountText', e.target.value)}
                          className={`w-full pl-6 pr-2 py-1.5 text-sm rounded-lg border tabular-nums text-right focus:outline-none focus:ring-2 focus:ring-emerald-500/30 ${
                            p?.amountText && parseRupeesToPaise(p.amountText) === null
                              ? 'border-rose-300'
                              : 'border-slate-200 focus:border-emerald-500'
                          }`}
                        />
                      </div>
                    )}

                    {splitType === 'percentage' && (
                      <div className="relative w-24">
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="0"
                          value={p?.percentText ?? ''}
                          onChange={(e) => updateField(id, 'percentText', e.target.value)}
                          className={`w-full pl-2 pr-6 py-1.5 text-sm rounded-lg border tabular-nums text-right focus:outline-none focus:ring-2 focus:ring-emerald-500/30 ${
                            p?.percentText && parsePercentToBps(p.percentText) === null
                              ? 'border-rose-300'
                              : 'border-slate-200 focus:border-emerald-500'
                          }`}
                        />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                          %
                        </span>
                      </div>
                    )}

                    {splitType === 'unequal' && (
                      <div className="relative w-24">
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          placeholder="1"
                          value={p?.weightText ?? '1'}
                          onChange={(e) => updateField(id, 'weightText', e.target.value)}
                          className="w-full pl-2 pr-7 py-1.5 text-sm rounded-lg border border-slate-200 tabular-nums text-right focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                        />
                        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">
                          x
                        </span>
                      </div>
                    )}

                    <span className="w-24 text-right text-xs font-semibold tabular-nums text-slate-600">
                      {amountPaise > 0 ? formatPaise(resolvedShare) : '₹0.00'}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Live validation banner */}
      {amountPaise > 0 && (
        <div
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border ${
            preview?.valid
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}
        >
          {preview?.valid ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Split balanced — exact total {formatPaise(amountPaise)} across{' '}
                {participants.length} {participants.length === 1 ? 'person' : 'people'}.
              </span>
            </>
          ) : (
            <>
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{preview?.message || 'Adjust values so the split matches the total.'}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}

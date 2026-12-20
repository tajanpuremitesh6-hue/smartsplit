import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Input, Textarea } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { SplitEditor } from './SplitEditor';
import { EXPENSE_CATEGORIES } from '../../config/constants';
import {
  computePreviewShares,
  paiseToInput,
  parsePercentToBps,
  parseRupeesToPaise,
} from '../../utils/money';
import { toDateInputValue } from '../../utils/date';
import { aiService } from '../../services/aiService';
import { extractErrorMessage } from '../../utils/error';
import { useToast } from '../../context/ToastContext';

export function ExpenseModal({
  open,
  onClose,
  onSubmit,
  groups = [],
  defaultGroupId = '',
  currentUserId,
  initialExpense = null,
  aiDraft = null,
  loading = false,
}) {
  const toast = useToast();
  const isEdit = Boolean(initialExpense?._id);

  const [groupId, setGroupId] = useState('');
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState('food');
  const [date, setDate] = useState(toDateInputValue());
  const [description, setDescription] = useState('');
  const [payer, setPayer] = useState('');
  const [splitType, setSplitType] = useState('equal');
  const [participants, setParticipants] = useState([]);
  const [suggesting, setSuggesting] = useState(false);
  const [error, setError] = useState('');

  const selectedGroup = useMemo(
    () => groups.find((g) => String(g._id) === String(groupId)),
    [groups, groupId]
  );

  const members = useMemo(() => selectedGroup?.members || [], [selectedGroup]);

  // Initialize form whenever modal opens
  useEffect(() => {
    if (!open) return;
    setError('');

    const source = initialExpense || aiDraft;
    const initGroupId = String(
      source?.group?._id || source?.group || source?.groupId || defaultGroupId || groups[0]?._id || ''
    );
    const groupObj = groups.find((g) => String(g._id) === initGroupId);
    const groupMembers = groupObj?.members || [];
    const defaultPayerId = String(
      source?.payer?._id || source?.payer || currentUserId || groupMembers[0]?.user?._id || ''
    );

    setGroupId(initGroupId);
    setTitle(source?.title || '');
    setAmountInput(source?.amountPaise ? paiseToInput(source.amountPaise) : '');
    setCategory(source?.category || 'food');
    setDate(toDateInputValue(source?.date));
    setDescription(source?.description || '');
    setPayer(defaultPayerId);
    setSplitType(source?.splitType || 'equal');

    if (source?.participants?.length) {
      setParticipants(
        source.participants.map((p) => ({
          user: String(p.user?._id || p.user),
          amountText: p.sharePaise ? paiseToInput(p.sharePaise) : '',
          percentText: Number.isInteger(p.percentageBps)
            ? (p.percentageBps / 100).toFixed(p.percentageBps % 100 === 0 ? 0 : 2)
            : '',
          weightText: p.weight !== undefined && p.weight !== null ? String(p.weight) : '1',
        }))
      );
    } else {
      setParticipants(
        groupMembers.map((m) => ({
          user: String(m.user?._id || m.user),
          amountText: '',
          percentText: '',
          weightText: '1',
        }))
      );
    }
  }, [open, initialExpense, aiDraft, defaultGroupId, groups, currentUserId]);

  const handleGroupChange = (nextGroupId) => {
    setGroupId(nextGroupId);
    const g = groups.find((item) => String(item._id) === String(nextGroupId));
    const nextMembers = g?.members || [];
    setPayer(
      nextMembers.some((m) => String(m.user?._id) === String(currentUserId))
        ? String(currentUserId)
        : String(nextMembers[0]?.user?._id || '')
    );
    setParticipants(
      nextMembers.map((m) => ({
        user: String(m.user?._id || m.user),
        amountText: '',
        percentText: '',
        weightText: '1',
      }))
    );
  };

  const amountPaise = parseRupeesToPaise(amountInput) || 0;

  const preview = useMemo(() => {
    const normalized = participants.map((p) => ({
      user: p.user,
      sharePaise: parseRupeesToPaise(p.amountText) ?? 0,
      percentageBps: parsePercentToBps(p.percentText) ?? 0,
      weight: Number(p.weightText || 0),
    }));
    return computePreviewShares({ amountPaise, splitType, participants: normalized });
  }, [amountPaise, splitType, participants]);

  const handleSuggestCategory = async () => {
    if (!title.trim()) {
      toast.info('Enter an expense title first so AI can suggest a category.');
      return;
    }
    setSuggesting(true);
    try {
      const data = await aiService.suggestCategory({ title: title.trim(), description: description.trim() });
      if (data.category) {
        setCategory(data.category);
        toast.success(`Suggested category: ${data.category} (confirm before saving)`);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Category suggestion unavailable.'));
    } finally {
      setSuggesting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!groupId) {
      setError('Select a group.');
      return;
    }
    if (title.trim().length < 2) {
      setError('Enter a descriptive expense title.');
      return;
    }
    if (!amountPaise || amountPaise <= 0) {
      setError('Enter a valid amount greater than ₹0.');
      return;
    }
    if (!payer) {
      setError('Select who paid for this expense.');
      return;
    }
    if (!participants.length || !preview.valid) {
      setError(preview.message || 'Check split values so they match the total.');
      return;
    }

    setError('');

    const payloadParticipants = participants.map((p) => {
      const base = { user: p.user };
      if (splitType === 'exact') base.sharePaise = parseRupeesToPaise(p.amountText) ?? 0;
      if (splitType === 'percentage') base.percentageBps = parsePercentToBps(p.percentText) ?? 0;
      if (splitType === 'unequal') base.weight = Number(p.weightText || 0);
      return base;
    });

    onSubmit({
      group: groupId,
      title: title.trim(),
      description: description.trim(),
      amountPaise,
      category,
      date: new Date(date).toISOString(),
      payer,
      splitType,
      participants: payloadParticipants,
      aiAssisted: Boolean(aiDraft),
    });
  };

  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      title={isEdit ? 'Edit expense' : aiDraft ? 'Confirm AI-parsed expense' : 'Add new expense'}
      subtitle={
        aiDraft
          ? 'Review every detail generated by AI before saving to your group.'
          : 'All splits are computed in exact integer paise.'
      }
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form="expense-form" loading={loading}>
            {isEdit ? 'Save changes' : aiDraft ? 'Confirm & Save Expense' : 'Add expense'}
          </Button>
        </>
      }
    >
      <form id="expense-form" onSubmit={handleSubmit} className="space-y-4">
        {aiDraft && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium text-emerald-800">
            <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
            AI pre-filled this form from your description. Please confirm before saving.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Group"
            value={groupId}
            onChange={(e) => handleGroupChange(e.target.value)}
            options={groups.map((g) => ({ value: g._id, label: g.name }))}
            disabled={isEdit}
            required
          />
          <Input
            label="Date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Title"
            placeholder="e.g., Dinner at Toit"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            containerClassName="sm:col-span-2"
            maxLength={120}
            required
          />
          <Input
            label="Amount (₹)"
            prefix="₹"
            inputMode="decimal"
            placeholder="0.00"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700">Category</label>
              <button
                type="button"
                onClick={handleSuggestCategory}
                disabled={suggesting}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:text-emerald-700 disabled:opacity-50"
              >
                <Sparkles className="w-3 h-3" />
                {suggesting ? 'Thinking…' : 'AI Suggest'}
              </button>
            </div>
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={EXPENSE_CATEGORIES.map((c) => ({ value: c.value, label: c.label }))}
            />
          </div>

          <Select
            label="Paid by"
            value={payer}
            onChange={(e) => setPayer(e.target.value)}
            options={members.map((m) => ({
              value: String(m.user?._id || m.user),
              label:
                String(m.user?._id || m.user) === String(currentUserId)
                  ? `${m.user?.name} (You)`
                  : m.user?.name || 'Member',
            }))}
            required
          />
        </div>

        {members.length > 0 && (
          <SplitEditor
            members={members}
            amountPaise={amountPaise}
            splitType={splitType}
            onSplitTypeChange={setSplitType}
            participants={participants}
            onParticipantsChange={setParticipants}
            preview={preview}
          />
        )}

        <Textarea
          label="Notes (optional)"
          placeholder="Add bill reference, restaurant note, or receipt details…"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          maxLength={1000}
        />

        {error && (
          <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}

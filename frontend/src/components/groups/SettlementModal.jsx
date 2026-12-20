import React, { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { SETTLEMENT_METHODS } from '../../config/constants';
import { paiseToInput, parseRupeesToPaise } from '../../utils/money';
import { toDateInputValue } from '../../utils/date';

export function SettlementModal({
  open,
  onClose,
  onSubmit,
  members = [],
  prefill = null,
  loading = false,
}) {
  const [fromUser, setFromUser] = useState('');
  const [toUser, setToUser] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [method, setMethod] = useState('upi');
  const [note, setNote] = useState('');
  const [settledAt, setSettledAt] = useState(toDateInputValue());
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const memberIds = members.map((m) => String(m.user?._id || m.user));
    setFromUser(prefill?.from?._id ? String(prefill.from._id) : memberIds[0] || '');
    setToUser(prefill?.to?._id ? String(prefill.to._id) : memberIds[1] || '');
    setAmountInput(prefill?.amountPaise ? paiseToInput(prefill.amountPaise) : '');
    setMethod('upi');
    setNote('');
    setSettledAt(toDateInputValue());
    setError('');
  }, [open, prefill, members]);

  const memberOptions = members.map((m) => ({
    value: String(m.user?._id || m.user),
    label: m.user?.name || 'Member',
  }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!fromUser || !toUser) {
      setError('Select both payer and recipient.');
      return;
    }
    if (fromUser === toUser) {
      setError('Payer and recipient must be different members.');
      return;
    }
    const amountPaise = parseRupeesToPaise(amountInput);
    if (!amountPaise || amountPaise <= 0) {
      setError('Enter a valid amount greater than ₹0.');
      return;
    }
    setError('');
    onSubmit({
      fromUser,
      toUser,
      amountPaise,
      method,
      note: note.trim(),
      settledAt: new Date(settledAt).toISOString(),
    });
  };

  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      title="Record settlement"
      subtitle="Log a payment made between group members to update balances."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form="settlement-form" loading={loading}>
            Record payment
          </Button>
        </>
      }
    >
      <form id="settlement-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Paid by"
            value={fromUser}
            onChange={(e) => setFromUser(e.target.value)}
            options={memberOptions}
            required
          />
          <Select
            label="Paid to"
            value={toUser}
            onChange={(e) => setToUser(e.target.value)}
            options={memberOptions}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Amount (₹)"
            prefix="₹"
            inputMode="decimal"
            placeholder="0.00"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            required
          />
          <Select
            label="Method"
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            options={SETTLEMENT_METHODS}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Settlement date"
            type="date"
            value={settledAt}
            onChange={(e) => setSettledAt(e.target.value)}
            required
          />
          <Input
            label="Note (optional)"
            placeholder="e.g., GPay ref #4912"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={300}
          />
        </div>

        {error && (
          <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}

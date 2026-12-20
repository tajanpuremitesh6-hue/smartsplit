import React, { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input, Textarea } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { GROUP_CATEGORIES } from '../../config/constants';

export function GroupModal({ open, onClose, onSubmit, initialData = null, loading = false }) {
  const isEdit = Boolean(initialData);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('home');
  const [simplifyDebts, setSimplifyDebts] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(initialData?.name || '');
    setDescription(initialData?.description || '');
    setCategory(initialData?.category || 'home');
    setSimplifyDebts(initialData?.simplifyDebts !== false);
    setError('');
  }, [open, initialData]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Group name must be at least 2 characters.');
      return;
    }
    setError('');
    onSubmit({
      name: name.trim(),
      description: description.trim(),
      category,
      simplifyDebts,
    });
  };

  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      title={isEdit ? 'Edit group' : 'Create a new group'}
      subtitle={
        isEdit
          ? 'Update group details and debt simplification preference.'
          : 'Organize shared expenses for trips, flatmates, or events.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form="group-form" loading={loading}>
            {isEdit ? 'Save changes' : 'Create group'}
          </Button>
        </>
      }
    >
      <form id="group-form" onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Group name"
          placeholder="e.g., Goa Long Weekend, Indiranagar Flat 4B"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={error}
          maxLength={100}
          required
          autoFocus
        />

        <Select
          label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          options={GROUP_CATEGORIES}
        />

        <Textarea
          label="Description"
          placeholder="What expenses will this group track?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={500}
          rows={3}
        />

        <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 cursor-pointer">
          <input
            type="checkbox"
            checked={simplifyDebts}
            onChange={(e) => setSimplifyDebts(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <div>
            <p className="text-sm font-medium text-navy-900">Simplify group debts</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Automatically compute the minimum number of transactions to settle everyone up.
            </p>
          </div>
        </label>
      </form>
    </Modal>
  );
}

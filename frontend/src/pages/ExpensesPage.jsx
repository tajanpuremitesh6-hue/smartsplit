import React, { useState } from 'react';
import { Plus, Receipt, Search } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { EmptyState } from '../components/ui/EmptyState';
import { ListSkeleton } from '../components/ui/Skeleton';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { ExpenseModal } from '../components/expenses/ExpenseModal';
import { ExpenseRow } from '../components/expenses/ExpenseRow';
import { AIExpenseBar } from '../components/expenses/AIExpenseBar';
import { EXPENSE_CATEGORIES, SPLIT_TYPES } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { useDebounce } from '../hooks/useDebounce';
import { expenseService } from '../services/expenseService';
import { groupService } from '../services/groupService';
import { formatPaise } from '../utils/money';
import { extractErrorMessage } from '../utils/error';

export function ExpensesPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [splitFilter, setSplitFilter] = useState('');
  const debouncedSearch = useDebounce(search, 250);

  const { data: groupData } = useAsync(() => groupService.list(), []);
  const groups = groupData?.groups || [];

  const { data, loading, error, reload } = useAsync(
    () =>
      expenseService.list({
        search: debouncedSearch || undefined,
        groupId: groupFilter || undefined,
        category: categoryFilter || undefined,
        splitType: splitFilter || undefined,
      }),
    [debouncedSearch, groupFilter, categoryFilter, splitFilter]
  );

  const expenses = data?.expenses || [];

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [aiDraft, setAiDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const handleOpenCreate = () => {
    if (!groups.length) {
      toast.info('Create a group first before adding an expense.');
      return;
    }
    setEditing(null);
    setAiDraft(null);
    setModalOpen(true);
  };

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editing?._id) {
        await expenseService.update(editing._id, payload);
        toast.success('Expense updated!');
      } else {
        await expenseService.create(payload);
        toast.success('Expense added!');
      }
      setModalOpen(false);
      setEditing(null);
      setAiDraft(null);
      reload();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await expenseService.remove(deleting._id);
      toast.success('Expense deleted.');
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  const totalPaise = expenses.reduce((sum, e) => sum + e.amountPaise, 0);

  return (
    <AppShell
      title="Expenses"
      subtitle="Search, filter, add, edit, or delete expenses across all your groups."
      onQuickAdd={handleOpenCreate}
    >
      <div className="space-y-6">
        <AIExpenseBar
          groups={groups}
          defaultGroupId={groupFilter}
          onConfirmDraft={(draft) => {
            setEditing(null);
            setAiDraft(draft);
            setModalOpen(true);
          }}
        />

        <ErrorBanner message={error} onRetry={reload} />

        {/* Filters */}
        <Card padding="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Input
              icon={Search}
              placeholder="Search title or notes…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              placeholder="All groups"
              options={groups.map((g) => ({ value: g._id, label: g.name }))}
            />
            <Select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              placeholder="All categories"
              options={EXPENSE_CATEGORIES.map((c) => ({ value: c.value, label: c.label }))}
            />
            <Select
              value={splitFilter}
              onChange={(e) => setSplitFilter(e.target.value)}
              placeholder="All split types"
              options={SPLIT_TYPES.map((s) => ({ value: s.value, label: s.label }))}
            />
          </div>
        </Card>

        {/* Ledger */}
        <Card padding="p-0">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-navy-900">
                {expenses.length} {expenses.length === 1 ? 'Expense' : 'Expenses'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Total shown: <span className="font-semibold text-navy-900">{formatPaise(totalPaise)}</span>
              </p>
            </div>
            <Button size="sm" onClick={handleOpenCreate}>
              <Plus className="w-4 h-4" />
              Add expense
            </Button>
          </div>

          {loading ? (
            <div className="p-5">
              <ListSkeleton rows={5} />
            </div>
          ) : !expenses.length ? (
            <EmptyState
              icon={Receipt}
              title="No expenses found"
              description="Try adjusting your filters or record your first shared expense."
              action={
                groups.length > 0 && (
                  <Button size="sm" onClick={handleOpenCreate}>
                    <Plus className="w-4 h-4" />
                    Add expense
                  </Button>
                )
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {expenses.map((exp) => (
                <ExpenseRow
                  key={exp._id}
                  expense={exp}
                  currentUserId={user?._id}
                  onEdit={(e) => {
                    setAiDraft(null);
                    setEditing(e);
                    setModalOpen(true);
                  }}
                  onDelete={(e) => setDeleting(e)}
                />
              ))}
            </div>
          )}
        </Card>
      </div>

      <ExpenseModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
          setAiDraft(null);
        }}
        onSubmit={handleSave}
        groups={groups}
        defaultGroupId={groupFilter}
        currentUserId={user?._id}
        initialExpense={editing}
        aiDraft={aiDraft}
        loading={saving}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title={deleting ? `Delete "${deleting.title}"?` : 'Delete expense'}
        description={
          deleting
            ? `This will remove ${formatPaise(deleting.amountPaise)} and recalculate all balances in the group.`
            : ''
        }
        confirmText="Delete expense"
        loading={deleteLoading}
      />
    </AppShell>
  );
}

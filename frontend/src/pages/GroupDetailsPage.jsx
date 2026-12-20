import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Users,
  HandCoins,
  Pencil,
  Trash2,
  Receipt,
  Scale,
  History,
  Activity as ActivityIcon,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { EmptyState } from '../components/ui/EmptyState';
import { ListSkeleton } from '../components/ui/Skeleton';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { ExpenseModal } from '../components/expenses/ExpenseModal';
import { ExpenseRow } from '../components/expenses/ExpenseRow';
import { GroupModal } from '../components/groups/GroupModal';
import { MemberManagerModal } from '../components/groups/MemberManagerModal';
import { SimplifiedDebtsCard } from '../components/groups/SimplifiedDebtsCard';
import { SettlementModal } from '../components/groups/SettlementModal';
import { AIExpenseBar } from '../components/expenses/AIExpenseBar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { groupService } from '../services/groupService';
import { expenseService } from '../services/expenseService';
import { settlementService } from '../services/settlementService';
import { formatPaise } from '../utils/money';
import { formatDate, formatRelativeTime } from '../utils/date';
import { SETTLEMENT_METHOD_MAP } from '../config/constants';
import { extractErrorMessage } from '../utils/error';

const TABS = [
  { id: 'expenses', label: 'Expenses', icon: Receipt },
  { id: 'balances', label: 'Balances & Debts', icon: Scale },
  { id: 'settlements', label: 'Settlements', icon: History },
  { id: 'activity', label: 'Activity', icon: ActivityIcon },
];

export function GroupDetailsPage() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const { data, loading, error, reload } = useAsync(
    () => groupService.getById(groupId),
    [groupId]
  );

  const [tab, setTab] = useState('expenses');
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [aiDraft, setAiDraft] = useState(null);
  const [savingExpense, setSavingExpense] = useState(false);

  const [editGroupOpen, setEditGroupOpen] = useState(false);
  const [savingGroup, setSavingGroup] = useState(false);

  const [membersOpen, setMembersOpen] = useState(false);
  const [addingMember, setAddingMember] = useState(false);
  const [removingMemberId, setRemovingMemberId] = useState(null);

  const [settlementOpen, setSettlementOpen] = useState(false);
  const [settlementPrefill, setSettlementPrefill] = useState(null);
  const [savingSettlement, setSavingSettlement] = useState(false);

  const [confirmState, setConfirmState] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const group = data?.group;
  const expenses = data?.expenses || [];
  const settlements = data?.settlements || [];
  const balances = data?.balances || [];
  const simplifiedDebts = data?.simplifiedDebts || [];
  const activities = data?.activities || [];

  const isAdmin = Boolean(
    group?.members?.find((m) => String(m.user?._id) === String(user?._id))?.role === 'admin'
  );

  const myBalance = balances.find((b) => String(b.user?._id) === String(user?._id))?.netPaise || 0;

  const handleSaveExpense = async (payload) => {
    setSavingExpense(true);
    try {
      if (editingExpense?._id) {
        await expenseService.update(editingExpense._id, payload);
        toast.success('Expense updated!');
      } else {
        await expenseService.create(payload);
        toast.success('Expense added!');
      }
      setExpenseModalOpen(false);
      setEditingExpense(null);
      setAiDraft(null);
      reload();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingExpense(false);
    }
  };

  const handleUpdateGroup = async (payload) => {
    setSavingGroup(true);
    try {
      await groupService.update(groupId, payload);
      toast.success('Group updated!');
      setEditGroupOpen(false);
      reload();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingGroup(false);
    }
  };

  const handleAddMember = async (email) => {
    setAddingMember(true);
    try {
      await groupService.addMember(groupId, email);
      toast.success(`Added ${email} to group!`);
      reload();
    } catch (err) {
      throw new Error(extractErrorMessage(err));
    } finally {
      setAddingMember(false);
    }
  };

  const handleRemoveMemberClick = (memberUser) => {
    setConfirmState({
      type: 'remove-member',
      title: `Remove ${memberUser.name}?`,
      description:
        memberUser._id === user?._id
          ? 'You will lose access to this group’s expenses. Your balance must be ₹0 to leave.'
          : `${memberUser.name} will be removed from this group. Their net balance must be ₹0 first.`,
      confirmText: 'Remove member',
      payload: memberUser,
    });
  };

  const handleRecordSettlement = async (payload) => {
    setSavingSettlement(true);
    try {
      await settlementService.create({ ...payload, group: groupId });
      toast.success('Settlement recorded!');
      setSettlementOpen(false);
      setSettlementPrefill(null);
      reload();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingSettlement(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmState) return;
    setConfirmLoading(true);
    try {
      if (confirmState.type === 'delete-group') {
        await groupService.remove(groupId);
        toast.success('Group deleted.');
        navigate('/groups', { replace: true });
        return;
      }
      if (confirmState.type === 'delete-expense') {
        await expenseService.remove(confirmState.payload._id);
        toast.success('Expense deleted.');
      }
      if (confirmState.type === 'delete-settlement') {
        await settlementService.remove(confirmState.payload._id);
        toast.success('Settlement reverted.');
      }
      if (confirmState.type === 'remove-member') {
        setRemovingMemberId(confirmState.payload._id);
        await groupService.removeMember(groupId, confirmState.payload._id);
        toast.success('Member removed.');
        if (String(confirmState.payload._id) === String(user?._id)) {
          navigate('/groups', { replace: true });
          return;
        }
      }
      setConfirmState(null);
      reload();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setConfirmLoading(false);
      setRemovingMemberId(null);
    }
  };

  return (
    <AppShell
      title={group?.name || 'Group Details'}
      subtitle={group?.description || 'Manage expenses, splits, balances, and settlements.'}
      onQuickAdd={
        group
          ? () => {
              setEditingExpense(null);
              setAiDraft(null);
              setExpenseModalOpen(true);
            }
          : undefined
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/groups"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
          >
            <ArrowLeft className="w-4 h-4" />
            All groups
          </Link>

          {group && (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => setMembersOpen(true)}>
                <Users className="w-4 h-4" />
                Members ({group.members?.length || 0})
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSettlementPrefill(null);
                  setSettlementOpen(true);
                }}
              >
                <HandCoins className="w-4 h-4" />
                Settle up
              </Button>
              {isAdmin && (
                <>
                  <Button variant="ghost" size="sm" onClick={() => setEditGroupOpen(true)}>
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="danger-outline"
                    size="sm"
                    onClick={() =>
                      setConfirmState({
                        type: 'delete-group',
                        title: `Delete "${group.name}"?`,
                        description:
                          'All expenses, settlements, and activity history in this group will be permanently deleted.',
                        confirmText: 'Delete group',
                      })
                    }
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </>
              )}
            </div>
          )}
        </div>

        <ErrorBanner message={error} onRetry={reload} />

        {loading && !group ? (
          <Card>
            <ListSkeleton rows={5} />
          </Card>
        ) : group ? (
          <>
            {/* Summary strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card padding="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Group Spend
                </p>
                <p className="text-2xl font-extrabold text-navy-900 mt-1.5 tabular-nums">
                  {formatPaise(data?.totalSpendPaise || 0)}
                </p>
                <p className="text-xs text-slate-500 mt-1">{expenses.length} recorded expenses</p>
              </Card>

              <Card padding="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Your Balance in Group
                </p>
                <p
                  className={`text-2xl font-extrabold mt-1.5 tabular-nums ${
                    myBalance > 0
                      ? 'text-emerald-600'
                      : myBalance < 0
                      ? 'text-rose-600'
                      : 'text-navy-900'
                  }`}
                >
                  {myBalance === 0
                    ? 'Settled'
                    : formatPaise(myBalance, { showSign: true })}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {myBalance > 0
                    ? 'You are owed money here'
                    : myBalance < 0
                    ? 'You owe money here'
                    : 'Zero pending balance'}
                </p>
              </Card>

              <Card padding="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Simplified Transactions
                </p>
                <p className="text-2xl font-extrabold text-navy-900 mt-1.5 tabular-nums">
                  {simplifiedDebts.length}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Minimum transfers to clear all debts
                </p>
              </Card>
            </div>

            {/* AI quick add scoped to this group */}
            <AIExpenseBar
              groups={[group]}
              defaultGroupId={group._id}
              onConfirmDraft={(draft) => {
                setEditingExpense(null);
                setAiDraft(draft);
                setExpenseModalOpen(true);
              }}
            />

            {/* Tabs */}
            <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-2xl overflow-x-auto">
              {TABS.map(({ id, label, icon: Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                      active
                        ? 'bg-navy-900 text-white shadow-sm'
                        : 'text-slate-600 hover:text-navy-900 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Tab panels */}
            {tab === 'expenses' && (
              <Card padding="p-0">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="text-base font-semibold text-navy-900">Group Expenses</h3>
                  <Button
                    size="xs"
                    onClick={() => {
                      setEditingExpense(null);
                      setAiDraft(null);
                      setExpenseModalOpen(true);
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add expense
                  </Button>
                </div>
                {!expenses.length ? (
                  <EmptyState
                    icon={Receipt}
                    title="No expenses in this group yet"
                    description="Add an expense to start splitting bills among members."
                  />
                ) : (
                  <div className="divide-y divide-slate-100">
                    {expenses.map((exp) => (
                      <ExpenseRow
                        key={exp._id}
                        expense={exp}
                        currentUserId={user?._id}
                        showGroup={false}
                        onEdit={(e) => {
                          setAiDraft(null);
                          setEditingExpense(e);
                          setExpenseModalOpen(true);
                        }}
                        onDelete={(e) =>
                          setConfirmState({
                            type: 'delete-expense',
                            title: `Delete "${e.title}"?`,
                            description: `This removes ${formatPaise(e.amountPaise)} from group balances immediately.`,
                            confirmText: 'Delete expense',
                            payload: e,
                          })
                        }
                      />
                    ))}
                  </div>
                )}
              </Card>
            )}

            {tab === 'balances' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <Card>
                  <CardHeader
                    title="Simplified Settlement Plan"
                    subtitle="Minimum-transaction algorithm reduces who pays whom."
                  />
                  <SimplifiedDebtsCard
                    transactions={simplifiedDebts}
                    currentUserId={user?._id}
                    onSettle={(tx) => {
                      setSettlementPrefill(tx);
                      setSettlementOpen(true);
                    }}
                  />
                </Card>

                <Card>
                  <CardHeader
                    title="Member Net Balances"
                    subtitle="Positive = owed money, negative = owes money."
                  />
                  <div className="space-y-2.5">
                    {balances.map((b) => (
                      <div
                        key={b.user?._id}
                        className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-100 bg-slate-50/50"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar name={b.user?.name} color={b.user?.avatarColor} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-navy-900 truncate">
                              {b.user?.name}{' '}
                              {String(b.user?._id) === String(user?._id) && (
                                <span className="text-slate-400 font-normal">(You)</span>
                              )}
                            </p>
                            <p className="text-xs text-slate-500 truncate">{b.user?.email}</p>
                          </div>
                        </div>
                        <Badge
                          tone={
                            b.netPaise > 0 ? 'emerald' : b.netPaise < 0 ? 'rose' : 'slate'
                          }
                          className="tabular-nums shrink-0"
                        >
                          {b.netPaise === 0
                            ? 'Settled'
                            : formatPaise(b.netPaise, { showSign: true })}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )}

            {tab === 'settlements' && (
              <Card padding="p-0">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="text-base font-semibold text-navy-900">Settlement History</h3>
                  <Button
                    size="xs"
                    onClick={() => {
                      setSettlementPrefill(null);
                      setSettlementOpen(true);
                    }}
                  >
                    <HandCoins className="w-3.5 h-3.5" />
                    Record payment
                  </Button>
                </div>
                {!settlements.length ? (
                  <EmptyState
                    icon={History}
                    title="No settlements recorded"
                    description="Payments logged between members appear here and immediately adjust balances."
                  />
                ) : (
                  <div className="divide-y divide-slate-100">
                    {settlements.map((s) => (
                      <div
                        key={s._id}
                        className="flex items-center justify-between gap-3 px-6 py-4"
                      >
                        <div className="min-w-0">
                          <p className="text-sm text-navy-900">
                            <span className="font-semibold">{s.fromUser?.name}</span> paid{' '}
                            <span className="font-semibold">{s.toUser?.name}</span>
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {formatDate(s.settledAt)} • {SETTLEMENT_METHOD_MAP[s.method] || s.method}
                            {s.note ? ` • ${s.note}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-sm font-bold text-emerald-600 tabular-nums">
                            {formatPaise(s.amountPaise)}
                          </span>
                          {(isAdmin || String(s.recordedBy?._id || s.recordedBy) === String(user?._id)) && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  type: 'delete-settlement',
                                  title: 'Revert this settlement?',
                                  description: `Removes the recorded payment of ${formatPaise(s.amountPaise)} and restores the previous balance.`,
                                  confirmText: 'Revert payment',
                                  payload: s,
                                })
                              }
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              aria-label="Revert settlement"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )}

            {tab === 'activity' && (
              <Card>
                <CardHeader title="Group Activity Log" subtitle="Audit trail of every change." />
                {!activities.length ? (
                  <p className="text-sm text-slate-500 py-6 text-center">No activity yet.</p>
                ) : (
                  <div className="space-y-3">
                    {activities.map((a) => (
                      <div
                        key={a._id}
                        className="flex items-start gap-3 p-3 rounded-xl bg-slate-50/70 border border-slate-100"
                      >
                        <Avatar
                          name={a.actor?.name}
                          color={a.actor?.avatarColor}
                          size="xs"
                          className="mt-0.5"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-slate-700">{a.summary}</p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {formatRelativeTime(a.createdAt)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )}
          </>
        ) : null}
      </div>

      {group && (
        <>
          <ExpenseModal
            open={expenseModalOpen}
            onClose={() => {
              setExpenseModalOpen(false);
              setEditingExpense(null);
              setAiDraft(null);
            }}
            onSubmit={handleSaveExpense}
            groups={[group]}
            defaultGroupId={group._id}
            currentUserId={user?._id}
            initialExpense={editingExpense}
            aiDraft={aiDraft}
            loading={savingExpense}
          />

          <GroupModal
            open={editGroupOpen}
            onClose={() => setEditGroupOpen(false)}
            onSubmit={handleUpdateGroup}
            initialData={group}
            loading={savingGroup}
          />

          <MemberManagerModal
            open={membersOpen}
            onClose={() => setMembersOpen(false)}
            group={group}
            balances={balances}
            currentUserId={user?._id}
            isAdmin={isAdmin}
            onAddMember={handleAddMember}
            onRemoveMember={handleRemoveMemberClick}
            adding={addingMember}
            removingId={removingMemberId}
          />

          <SettlementModal
            open={settlementOpen}
            onClose={() => {
              setSettlementOpen(false);
              setSettlementPrefill(null);
            }}
            onSubmit={handleRecordSettlement}
            members={group.members}
            prefill={settlementPrefill}
            loading={savingSettlement}
          />
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={handleConfirmAction}
        title={confirmState?.title}
        description={confirmState?.description}
        confirmText={confirmState?.confirmText}
        loading={confirmLoading}
      />
    </AppShell>
  );
}

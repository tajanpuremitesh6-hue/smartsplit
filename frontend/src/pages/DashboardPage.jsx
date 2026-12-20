import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingDown,
  TrendingUp,
  Wallet,
  ArrowRight,
  Users,
  Receipt,
  Plus,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { CardSkeleton, ListSkeleton } from '../components/ui/Skeleton';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { Badge } from '../components/ui/Badge';
import { AIExpenseBar } from '../components/expenses/AIExpenseBar';
import { ExpenseModal } from '../components/expenses/ExpenseModal';
import { ExpenseRow } from '../components/expenses/ExpenseRow';
import { GroupModal } from '../components/groups/GroupModal';
import { CategoryPieChart } from '../components/charts/CategoryPieChart';
import { MonthlySpendChart } from '../components/charts/MonthlySpendChart';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { dashboardService } from '../services/dashboardService';
import { groupService } from '../services/groupService';
import { expenseService } from '../services/expenseService';
import { formatPaise } from '../utils/money';
import { extractErrorMessage } from '../utils/error';

export function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();

  const { data, loading, error, reload } = useAsync(
    async () => {
      const [summary, groupRes] = await Promise.all([
        dashboardService.getSummary(),
        groupService.list(),
      ]);
      return { ...summary, allGroups: groupRes.groups || [] };
    },
    []
  );

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [aiDraft, setAiDraft] = useState(null);
  const [savingExpense, setSavingExpense] = useState(false);

  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [savingGroup, setSavingGroup] = useState(false);

  const groups = data?.allGroups || [];
  const totals = data?.totals || {
    totalYouOwePaise: 0,
    totalOwedToYouPaise: 0,
    netBalancePaise: 0,
  };

  const handleOpenAddExpense = () => {
    if (!groups.length) {
      toast.info('Create a group first before adding an expense.');
      setGroupModalOpen(true);
      return;
    }
    setAiDraft(null);
    setExpenseModalOpen(true);
  };

  const handleConfirmDraft = (draft) => {
    setAiDraft(draft);
    setExpenseModalOpen(true);
  };

  const handleSaveExpense = async (payload) => {
    setSavingExpense(true);
    try {
      await expenseService.create(payload);
      toast.success('Expense added and balances updated!');
      setExpenseModalOpen(false);
      setAiDraft(null);
      reload();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingExpense(false);
    }
  };

  const handleCreateGroup = async (payload) => {
    setSavingGroup(true);
    try {
      await groupService.create(payload);
      toast.success('Group created!');
      setGroupModalOpen(false);
      reload();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingGroup(false);
    }
  };

  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <AppShell
      title={`Hi, ${firstName}`}
      subtitle="Here is your live shared-expense overview."
      onQuickAdd={handleOpenAddExpense}
    >
      <div className="space-y-6">
        <ErrorBanner message={error} onRetry={reload} />

        {/* KPI row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {loading ? (
            <>
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </>
          ) : (
            <>
              <Card className="relative overflow-hidden">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Net Balance
                    </p>
                    <p
                      className={`text-3xl font-extrabold mt-2 tabular-nums ${
                        totals.netBalancePaise > 0
                          ? 'text-emerald-600'
                          : totals.netBalancePaise < 0
                          ? 'text-rose-600'
                          : 'text-navy-900'
                      }`}
                    >
                      {formatPaise(totals.netBalancePaise, { showSign: totals.netBalancePaise !== 0 })}
                    </p>
                    <p className="text-xs text-slate-500 mt-1.5">
                      {totals.netBalancePaise > 0
                        ? 'Overall you are owed money'
                        : totals.netBalancePaise < 0
                        ? 'Overall you owe money'
                        : 'You are completely settled up'}
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-navy-900 text-emerald-400 flex items-center justify-center shrink-0">
                    <Wallet className="w-5 h-5" />
                  </div>
                </div>
              </Card>

              <Card>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Others Owe You
                    </p>
                    <p className="text-3xl font-extrabold text-emerald-600 mt-2 tabular-nums">
                      {formatPaise(totals.totalOwedToYouPaise)}
                    </p>
                    <p className="text-xs text-slate-500 mt-1.5">
                      Positive balances across groups
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                </div>
              </Card>

              <Card>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      You Owe
                    </p>
                    <p className="text-3xl font-extrabold text-rose-600 mt-2 tabular-nums">
                      {formatPaise(totals.totalYouOwePaise)}
                    </p>
                    <p className="text-xs text-slate-500 mt-1.5">
                      Pending settlements across groups
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                    <TrendingDown className="w-5 h-5" />
                  </div>
                </div>
              </Card>
            </>
          )}
        </div>

        {/* AI Quick Entry */}
        <AIExpenseBar groups={groups} onConfirmDraft={handleConfirmDraft} />

        {/* Analytics preview */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <Card>
            <CardHeader
              title="Monthly Spending Trend"
              subtitle="Group total vs. your personal share"
              action={
                <Link
                  to="/analytics"
                  className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1"
                >
                  Full analytics
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              }
            />
            <MonthlySpendChart data={data?.monthlyTrend || []} height={240} />
          </Card>

          <Card>
            <CardHeader
              title="Spending by Category"
              subtitle="Your share across recent expenses"
            />
            <CategoryPieChart data={data?.categoryBreakdown || []} height={240} />
          </Card>
        </div>

        {/* Recent Transactions + Group Overview */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <Card className="xl:col-span-2" padding="p-0">
            <div className="px-6 pt-5 pb-3 flex items-center justify-between border-b border-slate-100">
              <div>
                <h3 className="text-base font-semibold text-navy-900">Recent Transactions</h3>
                <p className="text-xs text-slate-500 mt-0.5">Latest expenses across your groups</p>
              </div>
              <Link
                to="/expenses"
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1"
              >
                View all
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {loading ? (
              <div className="p-5">
                <ListSkeleton rows={4} />
              </div>
            ) : !data?.recentExpenses?.length ? (
              <EmptyState
                icon={Receipt}
                title="No expenses yet"
                description="Add your first shared expense manually or describe it using AI Quick Entry above."
                action={
                  <Button size="sm" onClick={handleOpenAddExpense}>
                    <Plus className="w-4 h-4" />
                    Add expense
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {data.recentExpenses.map((exp) => (
                  <ExpenseRow key={exp._id} expense={exp} currentUserId={user?._id} />
                ))}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Your Groups"
              subtitle={`${groups.length} active ${groups.length === 1 ? 'group' : 'groups'}`}
              action={
                <Button variant="secondary" size="xs" onClick={() => setGroupModalOpen(true)}>
                  <Plus className="w-3.5 h-3.5" />
                  New
                </Button>
              }
            />
            {loading ? (
              <ListSkeleton rows={3} />
            ) : !groups.length ? (
              <EmptyState
                icon={Users}
                title="No groups yet"
                description="Create a group for your flatmates, trip, or dinner crew."
                className="py-8"
              />
            ) : (
              <div className="space-y-2.5">
                {groups.slice(0, 5).map((g) => (
                  <Link
                    key={g._id}
                    to={`/groups/${g._id}`}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-100 hover:border-emerald-200 hover:bg-emerald-50/30 transition-all"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-navy-900 truncate">{g.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {g.members?.length || 0} members
                      </p>
                    </div>
                    <Badge
                      tone={
                        g.userNetBalancePaise > 0
                          ? 'emerald'
                          : g.userNetBalancePaise < 0
                          ? 'rose'
                          : 'slate'
                      }
                      className="tabular-nums shrink-0"
                    >
                      {g.userNetBalancePaise === 0
                        ? 'Settled'
                        : formatPaise(g.userNetBalancePaise, { showSign: true, compact: true })}
                    </Badge>
                  </Link>
                ))}
                {groups.length > 5 && (
                  <Link
                    to="/groups"
                    className="block text-center text-xs font-semibold text-emerald-600 hover:text-emerald-700 pt-2"
                  >
                    View all {groups.length} groups →
                  </Link>
                )}
              </div>
            )}
          </Card>
        </div>
      </div>

      <ExpenseModal
        open={expenseModalOpen}
        onClose={() => {
          setExpenseModalOpen(false);
          setAiDraft(null);
        }}
        onSubmit={handleSaveExpense}
        groups={groups}
        currentUserId={user?._id}
        aiDraft={aiDraft}
        loading={savingExpense}
      />

      <GroupModal
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        onSubmit={handleCreateGroup}
        loading={savingGroup}
      />
    </AppShell>
  );
}

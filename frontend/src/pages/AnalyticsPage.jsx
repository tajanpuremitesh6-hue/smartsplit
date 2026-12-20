import React, { useState } from 'react';
import { Sparkles, TrendingUp, Layers, RefreshCw } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { Badge } from '../components/ui/Badge';
import { CardSkeleton } from '../components/ui/Skeleton';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { CategoryPieChart } from '../components/charts/CategoryPieChart';
import { MonthlySpendChart } from '../components/charts/MonthlySpendChart';
import { GroupComparisonChart } from '../components/charts/GroupComparisonChart';
import { PayerBreakdownChart } from '../components/charts/PayerBreakdownChart';
import { useAsync } from '../hooks/useAsync';
import { useToast } from '../context/ToastContext';
import { analyticsService } from '../services/analyticsService';
import { groupService } from '../services/groupService';
import { aiService } from '../services/aiService';
import { formatPaise } from '../utils/money';
import { extractErrorMessage } from '../utils/error';

const RANGES = [
  { value: '1m', label: 'Last 30 days' },
  { value: '3m', label: 'Last 3 months' },
  { value: '6m', label: 'Last 6 months' },
  { value: '12m', label: 'Last 12 months' },
  { value: 'all', label: 'All time' },
];

export function AnalyticsPage() {
  const toast = useToast();
  const [range, setRange] = useState('6m');
  const [groupId, setGroupId] = useState('');
  const [insights, setInsights] = useState(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState('');

  const { data: groupData } = useAsync(() => groupService.list(), []);
  const groups = groupData?.groups || [];

  const { data, loading, error, reload } = useAsync(
    () =>
      analyticsService.getAnalytics({
        range,
        groupId: groupId || undefined,
      }),
    [range, groupId]
  );

  const summary = data?.summary || {
    totalGroupSpendPaise: 0,
    yourSharePaise: 0,
    totalPaidByYouPaise: 0,
    expenseCount: 0,
  };

  const handleGenerateInsights = async () => {
    setInsightsLoading(true);
    setInsightsError('');
    try {
      const res = await aiService.getInsights({
        range,
        groupId: groupId || undefined,
      });
      setInsights(res.insights);
      toast.success('AI spending insights generated!');
    } catch (err) {
      setInsightsError(extractErrorMessage(err, 'Could not generate AI insights.'));
    } finally {
      setInsightsLoading(false);
    }
  };

  return (
    <AppShell
      title="Analytics & Insights"
      subtitle="Understand where your shared money goes and spot saving opportunities."
    >
      <div className="space-y-6">
        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              options={RANGES}
              containerClassName="w-44"
            />
            <Select
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              placeholder="All groups"
              options={groups.map((g) => ({ value: g._id, label: g.name }))}
              containerClassName="w-52"
            />
          </div>
          <Button variant="navy" onClick={handleGenerateInsights} loading={insightsLoading}>
            <Sparkles className="w-4 h-4 text-emerald-400" />
            Generate AI Insights
          </Button>
        </div>

        <ErrorBanner message={error} onRetry={reload} />

        {/* Summary KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {loading ? (
            <>
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </>
          ) : (
            <>
              <Card padding="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Group Spend
                </p>
                <p className="text-2xl font-extrabold text-navy-900 mt-1.5 tabular-nums">
                  {formatPaise(summary.totalGroupSpendPaise)}
                </p>
              </Card>
              <Card padding="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Your Share
                </p>
                <p className="text-2xl font-extrabold text-emerald-600 mt-1.5 tabular-nums">
                  {formatPaise(summary.yourSharePaise)}
                </p>
              </Card>
              <Card padding="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Paid By You
                </p>
                <p className="text-2xl font-extrabold text-navy-900 mt-1.5 tabular-nums">
                  {formatPaise(summary.totalPaidByYouPaise)}
                </p>
              </Card>
              <Card padding="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Expense Count
                </p>
                <p className="text-2xl font-extrabold text-navy-900 mt-1.5 tabular-nums">
                  {summary.expenseCount}
                </p>
              </Card>
            </>
          )}
        </div>

        {/* AI Insights Card */}
        {(insights || insightsError) && (
          <Card className="bg-gradient-to-br from-navy-900 to-navy-800 text-white border-navy-700">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Gemini Spending Insights</h3>
                  <p className="text-xs text-slate-400">Generated from your aggregated spending data</p>
                </div>
              </div>
              <Button variant="secondary" size="xs" onClick={handleGenerateInsights} loading={insightsLoading}>
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh
              </Button>
            </div>

            {insightsError ? (
              <p className="text-sm text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl px-4 py-3">
                {insightsError}
              </p>
            ) : insights ? (
              <div className="space-y-4">
                <p className="text-sm text-slate-200 leading-relaxed">{insights.summary}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(insights.highlights || []).map((h, i) => (
                    <div
                      key={i}
                      className="rounded-xl bg-navy-950/50 border border-navy-700 p-3.5 flex items-start gap-2.5"
                    >
                      <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <p className="text-xs text-slate-200 leading-relaxed">{h}</p>
                    </div>
                  ))}
                </div>
                {insights.recommendations?.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                      Actionable Tips
                    </p>
                    <ul className="space-y-1.5">
                      {insights.recommendations.map((rec, i) => (
                        <li key={i} className="text-xs text-slate-300 flex items-start gap-2">
                          <Badge tone="emerald" className="text-[10px] px-1.5 py-0 mt-0.5">
                            {i + 1}
                          </Badge>
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : null}
          </Card>
        )}

        {/* Charts grid */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <Card>
            <CardHeader
              title="Monthly Trend"
              subtitle="Total group spend vs. your personal share"
            />
            <MonthlySpendChart data={data?.monthlyTrend || []} />
          </Card>

          <Card>
            <CardHeader
              title="Category Breakdown"
              subtitle="Your share distributed by expense category"
            />
            <CategoryPieChart data={data?.categoryBreakdown || []} />
          </Card>

          <Card>
            <CardHeader
              title="Group Comparison"
              subtitle="Spending across your active groups"
              action={<Layers className="w-4 h-4 text-slate-400" />}
            />
            <GroupComparisonChart data={data?.groupComparison || []} />
          </Card>

          <Card>
            <CardHeader
              title="Top Contributors"
              subtitle="Total amount paid upfront by each member"
            />
            <PayerBreakdownChart data={data?.payerBreakdown || []} />
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

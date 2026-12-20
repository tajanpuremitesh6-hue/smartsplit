import { Expense } from '../models/Expense.js';
import { Group } from '../models/Group.js';
import { assertGroupMember } from '../middleware/authorize.js';
import { listUserGroups } from './groupService.js';

function getStartDateForRange(range) {
  const now = new Date();
  if (range === '1m') return new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30);
  if (range === '3m') return new Date(now.getFullYear(), now.getMonth() - 2, 1);
  if (range === '6m') return new Date(now.getFullYear(), now.getMonth() - 5, 1);
  if (range === '12m') return new Date(now.getFullYear(), now.getMonth() - 11, 1);
  return null;
}

function monthKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
}

export async function getAnalyticsData({ userId, range = '6m', groupId }) {
  let groupIds;
  if (groupId) {
    await assertGroupMember(groupId, userId, { populate: false });
    groupIds = [groupId];
  } else {
    const groups = await Group.find({ 'members.user': userId }).select('_id name').lean();
    groupIds = groups.map((g) => g._id);
  }

  if (!groupIds.length) {
    return {
      summary: {
        totalGroupSpendPaise: 0,
        yourSharePaise: 0,
        totalPaidByYouPaise: 0,
        expenseCount: 0,
      },
      categoryBreakdown: [],
      monthlyTrend: [],
      groupComparison: [],
      payerBreakdown: [],
    };
  }

  const startDate = getStartDateForRange(range);
  const query = { group: { $in: groupIds } };
  if (startDate) query.date = { $gte: startDate };

  const expenses = await Expense.find(query)
    .populate('payer', 'name')
    .populate('group', 'name')
    .lean();

  let totalGroupSpendPaise = 0;
  let yourSharePaise = 0;
  let totalPaidByYouPaise = 0;

  const categoryMap = new Map();
  const monthlyMap = new Map();
  const groupMap = new Map();
  const payerMap = new Map();

  const uid = String(userId);

  for (const exp of expenses) {
    totalGroupSpendPaise += exp.amountPaise;

    const myPart = (exp.participants || []).find((p) => String(p.user) === uid);
    const myShare = myPart ? myPart.sharePaise : 0;
    yourSharePaise += myShare;

    const payerId = String(exp.payer?._id || exp.payer);
    if (payerId === uid) {
      totalPaidByYouPaise += exp.amountPaise;
    }

    // Category breakdown uses user's share when involved, otherwise 0
    if (myShare > 0) {
      categoryMap.set(exp.category, (categoryMap.get(exp.category) || 0) + myShare);
    }

    // Monthly trend
    const mk = monthKey(exp.date);
    const mEntry = monthlyMap.get(mk) || { key: mk, month: monthLabel(mk), totalPaise: 0, yourSharePaise: 0 };
    mEntry.totalPaise += exp.amountPaise;
    mEntry.yourSharePaise += myShare;
    monthlyMap.set(mk, mEntry);

    // Group comparison
    const gId = String(exp.group?._id || exp.group);
    const gEntry = groupMap.get(gId) || {
      name: exp.group?.name || 'Group',
      totalPaise: 0,
      yourSharePaise: 0,
    };
    gEntry.totalPaise += exp.amountPaise;
    gEntry.yourSharePaise += myShare;
    groupMap.set(gId, gEntry);

    // Payer breakdown
    const pName = exp.payer?.name || 'Member';
    payerMap.set(payerId, {
      name: payerId === uid ? `${pName} (You)` : pName,
      paidPaise: (payerMap.get(payerId)?.paidPaise || 0) + exp.amountPaise,
    });
  }

  return {
    summary: {
      totalGroupSpendPaise,
      yourSharePaise,
      totalPaidByYouPaise,
      expenseCount: expenses.length,
    },
    categoryBreakdown: Array.from(categoryMap.entries())
      .map(([category, totalPaise]) => ({ category, totalPaise }))
      .sort((a, b) => b.totalPaise - a.totalPaise),
    monthlyTrend: Array.from(monthlyMap.values()).sort((a, b) => a.key.localeCompare(b.key)),
    groupComparison: Array.from(groupMap.values()).sort((a, b) => b.totalPaise - a.totalPaise),
    payerBreakdown: Array.from(payerMap.values()).sort((a, b) => b.paidPaise - a.paidPaise),
  };
}

export async function getDashboardSummary(userId) {
  const [groups, analytics] = await Promise.all([
    listUserGroups(userId),
    getAnalyticsData({ userId, range: '6m' }),
  ]);

  let totalOwedToYouPaise = 0;
  let totalYouOwePaise = 0;
  for (const g of groups) {
    if (g.userNetBalancePaise > 0) totalOwedToYouPaise += g.userNetBalancePaise;
    else if (g.userNetBalancePaise < 0) totalYouOwePaise += Math.abs(g.userNetBalancePaise);
  }

  const groupIds = groups.map((g) => g._id);
  const recentExpenses = groupIds.length
    ? await Expense.find({ group: { $in: groupIds } })
        .populate('payer', 'name email avatarColor')
        .populate('participants.user', 'name email avatarColor')
        .populate('group', 'name')
        .sort({ date: -1, createdAt: -1 })
        .limit(8)
        .lean()
    : [];

  return {
    totals: {
      totalOwedToYouPaise,
      totalYouOwePaise,
      netBalancePaise: totalOwedToYouPaise - totalYouOwePaise,
    },
    recentExpenses,
    monthlyTrend: analytics.monthlyTrend,
    categoryBreakdown: analytics.categoryBreakdown,
  };
}

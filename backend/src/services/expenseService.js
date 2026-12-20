import { Expense } from '../models/Expense.js';
import { Group } from '../models/Group.js';
import { ApiError } from '../utils/ApiError.js';
import { assertGroupMember, isGroupMember } from '../middleware/authorize.js';
import { calculateParticipantShares, formatPaiseINR } from './moneyService.js';
import { logActivity } from './activityService.js';
import { notifyUsers } from './notificationService.js';

function assertParticipantsAreMembers(group, payerId, participants) {
  if (!isGroupMember(group, payerId)) {
    throw new ApiError(400, 'Selected payer is not a member of this group.', {
      code: 'PAYER_NOT_MEMBER',
    });
  }
  for (const p of participants) {
    if (!isGroupMember(group, p.user)) {
      throw new ApiError(400, 'All participants must be members of this group.', {
        code: 'PARTICIPANT_NOT_MEMBER',
      });
    }
  }
}

export async function listExpensesForUser({ userId, groupId, category, splitType, search, limit = 100 }) {
  let allowedGroupIds;
  if (groupId) {
    await assertGroupMember(groupId, userId, { populate: false });
    allowedGroupIds = [groupId];
  } else {
    const groups = await Group.find({ 'members.user': userId }).select('_id').lean();
    allowedGroupIds = groups.map((g) => g._id);
  }

  if (!allowedGroupIds.length) return [];

  const filter = { group: { $in: allowedGroupIds } };
  if (category) filter.category = category;
  if (splitType) filter.splitType = splitType;
  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  return Expense.find(filter)
    .populate('payer', 'name email avatarColor')
    .populate('participants.user', 'name email avatarColor')
    .populate('group', 'name category')
    .sort({ date: -1, createdAt: -1 })
    .limit(Math.min(Number(limit) || 100, 300))
    .lean();
}

export async function getExpenseById(expenseId, userId) {
  const expense = await Expense.findById(expenseId)
    .populate('payer', 'name email avatarColor')
    .populate('participants.user', 'name email avatarColor')
    .populate('group', 'name category');

  if (!expense) {
    throw new ApiError(404, 'Expense not found.', { code: 'EXPENSE_NOT_FOUND' });
  }

  await assertGroupMember(expense.group._id, userId, { populate: false });
  return expense.toObject();
}

export async function createExpense({ actor, payload }) {
  const group = await assertGroupMember(payload.group, actor._id, { populate: true });
  assertParticipantsAreMembers(group, payload.payer, payload.participants);

  const resolvedParticipants = calculateParticipantShares({
    amountPaise: payload.amountPaise,
    splitType: payload.splitType,
    participants: payload.participants,
  });

  const expense = await Expense.create({
    group: payload.group,
    title: payload.title,
    description: payload.description || '',
    amountPaise: payload.amountPaise,
    category: payload.category || 'other',
    date: payload.date ? new Date(payload.date) : new Date(),
    payer: payload.payer,
    splitType: payload.splitType,
    participants: resolvedParticipants,
    createdBy: actor._id,
    aiAssisted: Boolean(payload.aiAssisted),
  });

  const recipientIds = group.members.map((m) => m.user._id || m.user);
  await Promise.all([
    logActivity({
      group: group._id,
      actor: actor._id,
      action: 'expense_created',
      summary: `${actor.name} added "${expense.title}" (${formatPaiseINR(expense.amountPaise)}).`,
      metadata: { expenseId: expense._id, amountPaise: expense.amountPaise, splitType: expense.splitType },
    }),
    notifyUsers({
      recipientIds,
      actorId: actor._id,
      type: 'expense_added',
      title: `New expense in ${group.name}`,
      message: `${actor.name} added "${expense.title}" for ${formatPaiseINR(expense.amountPaise)}.`,
      group: group._id,
      expense: expense._id,
    }),
  ]);

  return Expense.findById(expense._id)
    .populate('payer', 'name email avatarColor')
    .populate('participants.user', 'name email avatarColor')
    .populate('group', 'name category')
    .lean();
}

export async function updateExpense({ expenseId, actor, updates }) {
  const expense = await Expense.findById(expenseId);
  if (!expense) {
    throw new ApiError(404, 'Expense not found.', { code: 'EXPENSE_NOT_FOUND' });
  }

  const group = await assertGroupMember(expense.group, actor._id, { populate: true });

  const nextAmount = updates.amountPaise ?? expense.amountPaise;
  const nextSplitType = updates.splitType ?? expense.splitType;
  const nextPayer = updates.payer ?? expense.payer;
  const nextParticipantsInput = updates.participants ?? expense.participants.map((p) => ({
    user: String(p.user),
    sharePaise: p.sharePaise,
    percentageBps: p.percentageBps ?? undefined,
    weight: p.weight ?? undefined,
  }));

  assertParticipantsAreMembers(group, nextPayer, nextParticipantsInput);

  const resolvedParticipants = calculateParticipantShares({
    amountPaise: nextAmount,
    splitType: nextSplitType,
    participants: nextParticipantsInput,
  });

  if (updates.title !== undefined) expense.title = updates.title;
  if (updates.description !== undefined) expense.description = updates.description;
  if (updates.category !== undefined) expense.category = updates.category;
  if (updates.date !== undefined) expense.date = new Date(updates.date);
  expense.amountPaise = nextAmount;
  expense.payer = nextPayer;
  expense.splitType = nextSplitType;
  expense.participants = resolvedParticipants;

  await expense.save();

  await logActivity({
    group: group._id,
    actor: actor._id,
    action: 'expense_updated',
    summary: `${actor.name} updated "${expense.title}" (${formatPaiseINR(expense.amountPaise)}).`,
    metadata: { expenseId: expense._id, amountPaise: expense.amountPaise },
  });

  return Expense.findById(expense._id)
    .populate('payer', 'name email avatarColor')
    .populate('participants.user', 'name email avatarColor')
    .populate('group', 'name category')
    .lean();
}

export async function deleteExpense({ expenseId, actor }) {
  const expense = await Expense.findById(expenseId);
  if (!expense) {
    throw new ApiError(404, 'Expense not found.', { code: 'EXPENSE_NOT_FOUND' });
  }

  const group = await assertGroupMember(expense.group, actor._id, { populate: true });
  await Expense.deleteOne({ _id: expense._id });

  await Promise.all([
    logActivity({
      group: group._id,
      actor: actor._id,
      action: 'expense_deleted',
      summary: `${actor.name} deleted "${expense.title}" (${formatPaiseINR(expense.amountPaise)}).`,
      metadata: { title: expense.title, amountPaise: expense.amountPaise },
    }),
    notifyUsers({
      recipientIds: group.members.map((m) => m.user._id || m.user),
      actorId: actor._id,
      type: 'expense_deleted',
      title: `Expense deleted in ${group.name}`,
      message: `${actor.name} deleted "${expense.title}" (${formatPaiseINR(expense.amountPaise)}).`,
      group: group._id,
    }),
  ]);
}

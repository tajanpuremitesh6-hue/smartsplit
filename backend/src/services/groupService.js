import { Group } from '../models/Group.js';
import { Expense } from '../models/Expense.js';
import { Settlement } from '../models/Settlement.js';
import { Activity } from '../models/Activity.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { assertGroupAdmin, assertGroupMember, isGroupAdmin, isGroupMember } from '../middleware/authorize.js';
import { buildGroupBalanceSummary } from './balanceService.js';
import { getGroupActivities, logActivity } from './activityService.js';
import { notifyUsers } from './notificationService.js';

export async function listUserGroups(userId) {
  const groups = await Group.find({ 'members.user': userId })
    .populate('members.user', 'name email avatarColor')
    .sort({ updatedAt: -1 })
    .lean();

  if (!groups.length) return [];

  const groupIds = groups.map((g) => g._id);
  const [allExpenses, allSettlements] = await Promise.all([
    Expense.find({ group: { $in: groupIds } }).lean(),
    Settlement.find({ group: { $in: groupIds } }).lean(),
  ]);

  const expensesByGroup = new Map();
  const settlementsByGroup = new Map();

  for (const e of allExpenses) {
    const key = String(e.group);
    if (!expensesByGroup.has(key)) expensesByGroup.set(key, []);
    expensesByGroup.get(key).push(e);
  }
  for (const s of allSettlements) {
    const key = String(s.group);
    if (!settlementsByGroup.has(key)) settlementsByGroup.set(key, []);
    settlementsByGroup.get(key).push(s);
  }

  return groups.map((group) => {
    const gExpenses = expensesByGroup.get(String(group._id)) || [];
    const gSettlements = settlementsByGroup.get(String(group._id)) || [];
    const totalSpendPaise = gExpenses.reduce((sum, e) => sum + e.amountPaise, 0);
    const { netMap } = buildGroupBalanceSummary({
      group,
      expenses: gExpenses,
      settlements: gSettlements,
    });

    return {
      ...group,
      totalSpendPaise,
      expenseCount: gExpenses.length,
      userNetBalancePaise: netMap.get(String(userId)) || 0,
    };
  });
}

export async function createGroup({ user, name, description, category, simplifyDebts }) {
  const group = await Group.create({
    name,
    description,
    category,
    simplifyDebts,
    createdBy: user._id,
    members: [{ user: user._id, role: 'admin', joinedAt: new Date() }],
  });

  await logActivity({
    group: group._id,
    actor: user._id,
    action: 'group_created',
    summary: `${user.name} created the group "${group.name}".`,
  });

  return Group.findById(group._id).populate('members.user', 'name email avatarColor').lean();
}

export async function getGroupDetails(groupId, userId) {
  const group = await assertGroupMember(groupId, userId, { populate: true });

  const [expenses, settlements, activities] = await Promise.all([
    Expense.find({ group: groupId })
      .populate('payer', 'name email avatarColor')
      .populate('participants.user', 'name email avatarColor')
      .populate('group', 'name')
      .sort({ date: -1, createdAt: -1 })
      .lean(),
    Settlement.find({ group: groupId })
      .populate('fromUser', 'name email avatarColor')
      .populate('toUser', 'name email avatarColor')
      .populate('recordedBy', 'name')
      .sort({ settledAt: -1, createdAt: -1 })
      .lean(),
    getGroupActivities(groupId, 40),
  ]);

  const { balances, simplifiedDebts } = buildGroupBalanceSummary({
    group,
    expenses,
    settlements,
  });
  const totalSpendPaise = expenses.reduce((sum, e) => sum + e.amountPaise, 0);

  return {
    group: group.toObject(),
    expenses,
    settlements,
    balances,
    simplifiedDebts,
    activities,
    totalSpendPaise,
  };
}

export async function updateGroup(groupId, userId, updates) {
  const group = await assertGroupMember(groupId, userId, { populate: true });
  assertGroupAdmin(group, userId);

  if (updates.name !== undefined) group.name = updates.name;
  if (updates.description !== undefined) group.description = updates.description;
  if (updates.category !== undefined) group.category = updates.category;
  if (updates.simplifyDebts !== undefined) group.simplifyDebts = updates.simplifyDebts;

  await group.save();
  await group.populate('members.user', 'name email avatarColor');

  await logActivity({
    group: group._id,
    actor: userId,
    action: 'group_updated',
    summary: `Updated group details for "${group.name}".`,
  });

  return group.toObject();
}

export async function deleteGroup(groupId, userId) {
  const group = await assertGroupMember(groupId, userId, { populate: false });
  assertGroupAdmin(group, userId);

  await Promise.all([
    Expense.deleteMany({ group: groupId }),
    Settlement.deleteMany({ group: groupId }),
    Activity.deleteMany({ group: groupId }),
    Group.deleteOne({ _id: groupId }),
  ]);
}

export async function addMemberToGroup({ groupId, actor, email }) {
  const group = await assertGroupMember(groupId, actor._id, { populate: true });
  const targetUser = await User.findOne({ email: email.toLowerCase().trim() });
  if (!targetUser) {
    throw new ApiError(
      404,
      `No SmartSplit user found with email ${email}. Ask them to register first.`,
      { code: 'USER_NOT_FOUND' }
    );
  }

  if (isGroupMember(group, targetUser._id)) {
    throw new ApiError(409, `${targetUser.name} is already a member of this group.`, {
      code: 'ALREADY_MEMBER',
    });
  }

  group.members.push({ user: targetUser._id, role: 'member', joinedAt: new Date() });
  await group.save();
  await group.populate('members.user', 'name email avatarColor');

  await Promise.all([
    logActivity({
      group: group._id,
      actor: actor._id,
      action: 'member_added',
      summary: `${actor.name} added ${targetUser.name} to the group.`,
      metadata: { memberEmail: targetUser.email },
    }),
    notifyUsers({
      recipientIds: [targetUser._id],
      actorId: actor._id,
      type: 'group_added',
      title: `Added to ${group.name}`,
      message: `${actor.name} added you to the group "${group.name}".`,
      group: group._id,
    }),
  ]);

  return group.toObject();
}

export async function removeMemberFromGroup({ groupId, actor, targetUserId }) {
  const group = await assertGroupMember(groupId, actor._id, { populate: true });
  const isSelf = String(actor._id) === String(targetUserId);

  if (!isSelf && !isGroupAdmin(group, actor._id)) {
    throw new ApiError(403, 'Only group admins can remove other members.', {
      code: 'ADMIN_REQUIRED',
    });
  }

  const targetEntry = group.members.find(
    (m) => String(m.user?._id || m.user) === String(targetUserId)
  );
  if (!targetEntry) {
    throw new ApiError(404, 'Member not found in this group.', { code: 'MEMBER_NOT_FOUND' });
  }

  if (group.members.length <= 1) {
    throw new ApiError(400, 'A group must have at least one member. Delete the group instead.', {
      code: 'LAST_MEMBER',
    });
  }

  // Enforce zero-balance guard so accounting stays coherent
  const [expenses, settlements] = await Promise.all([
    Expense.find({ group: groupId }).lean(),
    Settlement.find({ group: groupId }).lean(),
  ]);
  const { netMap } = buildGroupBalanceSummary({ group, expenses, settlements });
  const net = netMap.get(String(targetUserId)) || 0;
  if (net !== 0) {
    throw new ApiError(
      400,
      'Cannot remove a member with a non-zero balance. Please settle all dues first.',
      { code: 'NON_ZERO_BALANCE' }
    );
  }

  const targetName = targetEntry.user?.name || 'Member';
  group.members = group.members.filter(
    (m) => String(m.user?._id || m.user) !== String(targetUserId)
  );

  // If the last admin left, promote the oldest remaining member to admin
  if (!group.members.some((m) => m.role === 'admin')) {
    group.members[0].role = 'admin';
  }

  await group.save();
  await group.populate('members.user', 'name email avatarColor');

  await Promise.all([
    logActivity({
      group: group._id,
      actor: actor._id,
      action: 'member_removed',
      summary: isSelf
        ? `${targetName} left the group.`
        : `${actor.name} removed ${targetName} from the group.`,
    }),
    !isSelf
      ? notifyUsers({
          recipientIds: [targetUserId],
          actorId: actor._id,
          type: 'member_removed',
          title: `Removed from ${group.name}`,
          message: `${actor.name} removed you from "${group.name}".`,
          group: group._id,
        })
      : Promise.resolve(),
  ]);

  return group.toObject();
}

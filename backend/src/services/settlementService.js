import { Settlement } from '../models/Settlement.js';
import { Group } from '../models/Group.js';
import { ApiError } from '../utils/ApiError.js';
import { assertGroupMember, isGroupAdmin, isGroupMember } from '../middleware/authorize.js';
import { formatPaiseINR } from './moneyService.js';
import { logActivity } from './activityService.js';
import { notifyUsers } from './notificationService.js';

export async function listSettlementsForUser({ userId, groupId }) {
  let groupIds;
  if (groupId) {
    await assertGroupMember(groupId, userId, { populate: false });
    groupIds = [groupId];
  } else {
    const groups = await Group.find({ 'members.user': userId }).select('_id').lean();
    groupIds = groups.map((g) => g._id);
  }
  if (!groupIds.length) return [];

  return Settlement.find({ group: { $in: groupIds } })
    .populate('group', 'name')
    .populate('fromUser', 'name email avatarColor')
    .populate('toUser', 'name email avatarColor')
    .populate('recordedBy', 'name')
    .sort({ settledAt: -1, createdAt: -1 })
    .lean();
}

export async function createSettlement({ actor, payload }) {
  const group = await assertGroupMember(payload.group, actor._id, { populate: true });

  if (!isGroupMember(group, payload.fromUser) || !isGroupMember(group, payload.toUser)) {
    throw new ApiError(400, 'Both settlement participants must be members of the group.', {
      code: 'NOT_GROUP_MEMBER',
    });
  }

  const settlement = await Settlement.create({
    group: payload.group,
    fromUser: payload.fromUser,
    toUser: payload.toUser,
    amountPaise: payload.amountPaise,
    method: payload.method || 'upi',
    note: payload.note || '',
    settledAt: payload.settledAt ? new Date(payload.settledAt) : new Date(),
    recordedBy: actor._id,
  });

  const populated = await Settlement.findById(settlement._id)
    .populate('group', 'name')
    .populate('fromUser', 'name email avatarColor')
    .populate('toUser', 'name email avatarColor')
    .populate('recordedBy', 'name')
    .lean();

  await Promise.all([
    logActivity({
      group: group._id,
      actor: actor._id,
      action: 'settlement_created',
      summary: `${populated.fromUser.name} paid ${populated.toUser.name} ${formatPaiseINR(populated.amountPaise)}.`,
      metadata: { settlementId: settlement._id, amountPaise: settlement.amountPaise, method: settlement.method },
    }),
    notifyUsers({
      recipientIds: [payload.fromUser, payload.toUser],
      actorId: actor._id,
      type: 'settlement_recorded',
      title: `Settlement recorded in ${group.name}`,
      message: `${populated.fromUser.name} paid ${populated.toUser.name} ${formatPaiseINR(populated.amountPaise)}.`,
      group: group._id,
      settlement: settlement._id,
    }),
  ]);

  return populated;
}

export async function deleteSettlement({ settlementId, actor }) {
  const settlement = await Settlement.findById(settlementId);
  if (!settlement) {
    throw new ApiError(404, 'Settlement not found.', { code: 'SETTLEMENT_NOT_FOUND' });
  }

  const group = await assertGroupMember(settlement.group, actor._id, { populate: false });
  const isRecorder = String(settlement.recordedBy) === String(actor._id);
  if (!isRecorder && !isGroupAdmin(group, actor._id)) {
    throw new ApiError(403, 'Only the recorder or a group admin can revert this settlement.', {
      code: 'FORBIDDEN',
    });
  }

  await Settlement.deleteOne({ _id: settlement._id });

  await logActivity({
    group: group._id,
    actor: actor._id,
    action: 'settlement_deleted',
    summary: `${actor.name} reverted a settlement of ${formatPaiseINR(settlement.amountPaise)}.`,
    metadata: { amountPaise: settlement.amountPaise },
  });
}

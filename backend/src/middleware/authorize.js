import { Group } from '../models/Group.js';
import { ApiError } from '../utils/ApiError.js';

export function isGroupMember(group, userId) {
  return (group?.members || []).some(
    (m) => String(m.user?._id || m.user) === String(userId)
  );
}

export function isGroupAdmin(group, userId) {
  return (group?.members || []).some(
    (m) => String(m.user?._id || m.user) === String(userId) && m.role === 'admin'
  );
}

/**
 * Load a group and assert that `userId` is an active member.
 * Prevents unauthorized access to private groups, expenses, and settlements.
 */
export async function assertGroupMember(groupId, userId, { populate = true } = {}) {
  const query = Group.findById(groupId);
  if (populate) {
    query.populate('members.user', 'name email avatarColor');
  }
  const group = await query;
  if (!group) {
    throw new ApiError(404, 'Group not found.', { code: 'GROUP_NOT_FOUND' });
  }
  if (!isGroupMember(group, userId)) {
    throw new ApiError(403, 'You do not have permission to access this group.', {
      code: 'FORBIDDEN',
    });
  }
  return group;
}

export function assertGroupAdmin(group, userId) {
  if (!isGroupAdmin(group, userId)) {
    throw new ApiError(403, 'Only group admins can perform this action.', {
      code: 'ADMIN_REQUIRED',
    });
  }
}

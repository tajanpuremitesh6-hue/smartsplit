import { Activity } from '../models/Activity.js';

export async function logActivity({ group, actor, action, summary, metadata = {} }) {
  try {
    return await Activity.create({ group, actor, action, summary, metadata });
  } catch (err) {
    console.error('[ActivityLog Error]', err.message);
    return null;
  }
}

export async function getGroupActivities(groupId, limit = 40) {
  return Activity.find({ group: groupId })
    .populate('actor', 'name email avatarColor')
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
}

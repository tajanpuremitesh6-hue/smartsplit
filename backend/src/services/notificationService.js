import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';

export async function notifyUsers({
  recipientIds = [],
  actorId = null,
  type,
  title,
  message,
  group = null,
  expense = null,
  settlement = null,
}) {
  try {
    const uniqueIds = [...new Set(recipientIds.map((id) => String(id)))].filter(
      (id) => !actorId || id !== String(actorId)
    );
    if (!uniqueIds.length) return [];

    // Respect each recipient's in-app notification preference
    const recipients = await User.find({
      _id: { $in: uniqueIds },
      'preferences.inAppNotifications': { $ne: false },
    })
      .select('_id')
      .lean();

    if (!recipients.length) return [];

    const docs = recipients.map((r) => ({
      recipient: r._id,
      actor: actorId,
      type,
      title,
      message,
      group,
      expense,
      settlement,
    }));

    return await Notification.insertMany(docs);
  } catch (err) {
    console.error('[Notification Error]', err.message);
    return [];
  }
}

export async function listNotificationsForUser(userId, limit = 25) {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ recipient: userId })
      .populate('actor', 'name avatarColor')
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean(),
    Notification.countDocuments({ recipient: userId, read: false }),
  ]);

  return { notifications, unreadCount };
}

export async function markNotificationRead(notificationId, userId) {
  return Notification.findOneAndUpdate(
    { _id: notificationId, recipient: userId },
    { read: true },
    { new: true }
  );
}

export async function markAllNotificationsRead(userId) {
  await Notification.updateMany({ recipient: userId, read: false }, { read: true });
}

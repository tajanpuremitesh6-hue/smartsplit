import { asyncHandler } from '../utils/asyncHandler.js';
import { getAnalyticsData, getDashboardSummary } from '../services/analyticsService.js';
import {
  listNotificationsForUser,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService.js';
import { ApiError } from '../utils/ApiError.js';

export const getDashboard = asyncHandler(async (req, res) => {
  const summary = await getDashboardSummary(req.user._id);
  res.json({ success: true, ...summary });
});

export const getAnalytics = asyncHandler(async (req, res) => {
  const data = await getAnalyticsData({
    userId: req.user._id,
    range: req.query.range || '6m',
    groupId: req.query.groupId || undefined,
  });
  res.json({ success: true, ...data });
});

export const listNotifications = asyncHandler(async (req, res) => {
  const data = await listNotificationsForUser(req.user._id);
  res.json({ success: true, ...data });
});

export const readNotification = asyncHandler(async (req, res) => {
  const notif = await markNotificationRead(req.params.id, req.user._id);
  if (!notif) {
    throw new ApiError(404, 'Notification not found.', { code: 'NOT_FOUND' });
  }
  res.json({ success: true, notification: notif });
});

export const readAllNotifications = asyncHandler(async (req, res) => {
  await markAllNotificationsRead(req.user._id);
  res.json({ success: true });
});

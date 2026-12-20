import { Router } from 'express';
import mongoose from 'mongoose';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import groupRoutes from './groupRoutes.js';
import expenseRoutes from './expenseRoutes.js';
import settlementRoutes from './settlementRoutes.js';
import aiRoutes from './aiRoutes.js';
import * as miscController from '../controllers/miscController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    status: 'ok',
    dbState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/groups', groupRoutes);
router.use('/expenses', expenseRoutes);
router.use('/settlements', settlementRoutes);
router.use('/ai', aiRoutes);

router.get('/dashboard', requireAuth, miscController.getDashboard);
router.get('/analytics', requireAuth, miscController.getAnalytics);
router.get('/notifications', requireAuth, miscController.listNotifications);
router.patch('/notifications/read-all', requireAuth, miscController.readAllNotifications);
router.patch('/notifications/:id/read', requireAuth, miscController.readNotification);

export default router;

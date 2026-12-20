import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createSettlement,
  deleteSettlement,
  listSettlementsForUser,
} from '../services/settlementService.js';

export const list = asyncHandler(async (req, res) => {
  const settlements = await listSettlementsForUser({
    userId: req.user._id,
    groupId: req.query.groupId,
  });
  res.json({ success: true, settlements });
});

export const create = asyncHandler(async (req, res) => {
  const settlement = await createSettlement({ actor: req.user, payload: req.body });
  res.status(201).json({ success: true, settlement });
});

export const remove = asyncHandler(async (req, res) => {
  await deleteSettlement({ settlementId: req.params.settlementId, actor: req.user });
  res.json({ success: true, message: 'Settlement reverted successfully.' });
});

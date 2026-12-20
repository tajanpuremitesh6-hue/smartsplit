import { asyncHandler } from '../utils/asyncHandler.js';
import {
  addMemberToGroup,
  createGroup,
  deleteGroup,
  getGroupDetails,
  listUserGroups,
  removeMemberFromGroup,
  updateGroup,
} from '../services/groupService.js';

export const list = asyncHandler(async (req, res) => {
  const groups = await listUserGroups(req.user._id);
  res.json({ success: true, groups });
});

export const create = asyncHandler(async (req, res) => {
  const group = await createGroup({ user: req.user, ...req.body });
  res.status(201).json({ success: true, group });
});

export const getOne = asyncHandler(async (req, res) => {
  const details = await getGroupDetails(req.params.groupId, req.user._id);
  res.json({ success: true, ...details });
});

export const update = asyncHandler(async (req, res) => {
  const group = await updateGroup(req.params.groupId, req.user._id, req.body);
  res.json({ success: true, group });
});

export const remove = asyncHandler(async (req, res) => {
  await deleteGroup(req.params.groupId, req.user._id);
  res.json({ success: true, message: 'Group deleted successfully.' });
});

export const addMember = asyncHandler(async (req, res) => {
  const group = await addMemberToGroup({
    groupId: req.params.groupId,
    actor: req.user,
    email: req.body.email,
  });
  res.status(201).json({ success: true, group });
});

export const removeMember = asyncHandler(async (req, res) => {
  const group = await removeMemberFromGroup({
    groupId: req.params.groupId,
    actor: req.user,
    targetUserId: req.params.userId,
  });
  res.json({ success: true, group });
});

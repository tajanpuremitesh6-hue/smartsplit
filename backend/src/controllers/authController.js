import { asyncHandler } from '../utils/asyncHandler.js';
import {
  changeUserPassword,
  loginUser,
  lookupUserByEmail,
  registerUser,
  updateUserProfile,
} from '../services/authService.js';

export const register = asyncHandler(async (req, res) => {
  const result = await registerUser(req.body);
  res.status(201).json({ success: true, ...result });
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body);
  res.json({ success: true, ...result });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user.toSafeJSON() });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await updateUserProfile(req.user._id, req.body);
  res.json({ success: true, user });
});

export const changePassword = asyncHandler(async (req, res) => {
  await changeUserPassword(req.user._id, req.body);
  res.json({ success: true, message: 'Password updated successfully.' });
});

export const lookupUser = asyncHandler(async (req, res) => {
  const email = req.query.email || '';
  const user = email ? await lookupUserByEmail(email) : null;
  res.json({ success: true, user });
});

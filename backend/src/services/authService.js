import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { pickAvatarColor } from '../utils/constants.js';

const BCRYPT_ROUNDS = 12;

function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export async function registerUser({ name, email, password }) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.', {
      code: 'EMAIL_EXISTS',
    });
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({
    name,
    email,
    passwordHash,
    avatarColor: pickAvatarColor(email),
    lastLoginAt: new Date(),
  });

  const token = signToken(user._id);
  return { user: user.toSafeJSON(), token };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.', { code: 'INVALID_CREDENTIALS' });
  }

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) {
    throw new ApiError(401, 'Invalid email or password.', { code: 'INVALID_CREDENTIALS' });
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken(user._id);
  return { user: user.toSafeJSON(), token };
}

export async function updateUserProfile(userId, updates) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found.', { code: 'USER_NOT_FOUND' });
  }

  if (updates.name !== undefined) user.name = updates.name;
  if (updates.preferences) {
    user.preferences = {
      ...user.preferences.toObject?.(),
      ...updates.preferences,
    };
  }

  await user.save();
  return user.toSafeJSON();
}

export async function changeUserPassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'User not found.', { code: 'USER_NOT_FOUND' });
  }

  const match = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!match) {
    throw new ApiError(400, 'Current password is incorrect.', { code: 'WRONG_PASSWORD' });
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await user.save();
}

export async function lookupUserByEmail(email) {
  const user = await User.findOne({ email: String(email).trim().toLowerCase() })
    .select('_id name email avatarColor')
    .lean();
  return user || null;
}

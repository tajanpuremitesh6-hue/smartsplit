import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required. Please sign in.', { code: 'UNAUTHORIZED' });
  }

  const token = header.slice(7).trim();
  if (!token) {
    throw new ApiError(401, 'Authentication token missing.', { code: 'UNAUTHORIZED' });
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new ApiError(401, 'Invalid or expired session token. Please sign in again.', {
      code: 'INVALID_TOKEN',
    });
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new ApiError(401, 'Account not found. Please sign in again.', { code: 'USER_NOT_FOUND' });
  }

  req.user = user;
  next();
});

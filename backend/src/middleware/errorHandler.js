import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`, { code: 'NOT_FOUND' }));
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'An unexpected server error occurred.';
  let details = err.details || null;

  if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid identifier for field "${err.path}".`;
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    code = 'MONGOOSE_VALIDATION_ERROR';
    const msgs = Object.values(err.errors).map((e) => e.message);
    message = msgs[0] || 'Database validation failed.';
    details = msgs;
  } else if (err.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_KEY';
    const field = Object.keys(err.keyPattern || {})[0] || 'value';
    message = `A record with that ${field} already exists.`;
  }

  if (statusCode >= 500 && env.NODE_ENV === 'production') {
    message = 'Internal server error.';
    details = null;
  }

  if (statusCode >= 500 && env.NODE_ENV !== 'test') {
    console.error('[SmartSplit Error]', err);
  }

  const payload = {
    success: false,
    code,
    message,
  };
  if (details) payload.errors = details;
  if (env.NODE_ENV === 'development' && statusCode >= 500) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
}

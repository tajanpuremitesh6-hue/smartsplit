import { ApiError } from '../utils/ApiError.js';

export function validate(schema, source = 'body') {
  return function validateMiddleware(req, _res, next) {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(
        new ApiError(400, errors[0]?.message || 'Validation failed.', {
          code: 'VALIDATION_ERROR',
          details: errors,
        })
      );
    }
    req[source] = result.data;
    return next();
  };
}

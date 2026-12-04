import { AppError } from '../utils/apiResponse.js';

export function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const details = parsed.error.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      }));
      return next(new AppError('Validation failed.', 400, details));
    }
    req.body = parsed.data;
    next();
  };
}

import { User } from '../models/User.js';
import { AppError } from '../utils/apiResponse.js';
import { verifyAccessToken } from '../utils/jwt.js';

export async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication required.', 401));
    }

    const token = authHeader.slice(7);
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.sub).select('-passwordHash -refreshTokenHash');

    if (!user) {
      return next(new AppError('Account no longer exists.', 401));
    }
    if (user.status === 'suspended') {
      return next(new AppError('Account is suspended. Contact an administrator.', 403));
    }

    req.user = user;
    next();
  } catch (err) {
    next(new AppError('Invalid or expired authentication token.', 401));
  }
}

export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to access this resource.', 403));
    }
    next();
  };
}

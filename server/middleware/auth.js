import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AUTH_COOKIE_NAME, parseCookies } from '../utils/cookies.js';

const extractTokenFromRequest = (req) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[AUTH_COOKIE_NAME] || null;
};

export const protect = asyncHandler(async (req, _res, next) => {
  const token = extractTokenFromRequest(req);

  if (!token) {
    throw new AppError('Authentication required. Please sign in.', 401, 'AUTH_REQUIRED');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new AppError('Session expired or invalid token. Please sign in again.', 401, 'INVALID_TOKEN');
  }

  const user = await User.findById(decoded.id);
  if (!user || !user.active) {
    throw new AppError('Account not found or deactivated.', 401, 'ACCOUNT_INACTIVE');
  }

  req.user = user;
  next();
});

export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401, 'AUTH_REQUIRED'));
  }
  if (!roles.includes(req.user.role)) {
    return next(new AppError('Access denied. Insufficient permissions.', 403, 'FORBIDDEN'));
  }
  return next();
};

export const optionalAuth = async (req, _res, next) => {
  try {
    const token = extractTokenFromRequest(req);
    if (token) {
      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.id);
      if (user && user.active) {
        req.user = user;
      }
    }
  } catch {
    // Ignore invalid optional tokens
  }
  next();
};

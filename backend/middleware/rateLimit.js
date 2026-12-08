import rateLimit from 'express-rate-limit';
import { HttpError } from '../utils/httpError.js';

const common = { standardHeaders: 'draft-7', legacyHeaders: false };

/** Brute-force protection for sign in / sign up, keyed by IP. */
export const authLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  limit: 30,
  handler: (_req, _res, next) =>
    next(new HttpError(429, 'Too many attempts. Please wait a few minutes and try again.')),
});

/** Limits AI usage per signed-in user. Must run after requireAuth. */
export const assistantLimiter = rateLimit({
  ...common,
  windowMs: 60 * 1000,
  limit: 15,
  keyGenerator: (req) => `user:${req.user._id}`,
  handler: (_req, _res, next) =>
    next(new HttpError(429, "You're using the assistant very quickly. Please wait a minute and try again.")),
});

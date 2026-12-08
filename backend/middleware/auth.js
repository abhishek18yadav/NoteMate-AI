// Verifies the "Authorization: Bearer <jwt>" header and attaches req.user.
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { HttpError } from '../utils/httpError.js';
import { isObjectId } from '../utils/validate.js';

export async function requireAuth(req, _res, next) {
  const [scheme, token] = (req.get('authorization') || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new HttpError(401, 'Please sign in to continue.');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Your session has expired. Please sign in again.');
  }

  // Make sure the account still exists (e.g. it wasn't deleted).
  const user = isObjectId(payload.sub) ? await User.findById(payload.sub) : null;
  if (!user) throw new HttpError(401, 'Your session is no longer valid. Please sign in again.');

  req.user = user;
  next();
}

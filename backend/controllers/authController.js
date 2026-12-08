import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { HttpError } from '../utils/httpError.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Compared against when an email doesn't exist so response timing stays similar.
const DUMMY_HASH = bcrypt.hashSync('timing-safe-placeholder', 12);

const signToken = (user) =>
  jwt.sign({ sub: user._id.toString() }, env.jwtSecret, { expiresIn: env.jwtExpiresIn, algorithm: 'HS256' });

function validateCredentials({ name, email, password }, { requireName }) {
  const errors = {};
  if (requireName && (typeof name !== 'string' || !name.trim() || name.trim().length > 80)) {
    errors.name = 'Please enter your name (up to 80 characters).';
  }
  if (typeof email !== 'string' || email.length > 254 || !EMAIL_RE.test(email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (typeof password !== 'string' || password.length < (requireName ? 8 : 1) || password.length > 128) {
    errors.password = requireName ? 'Password must be 8 to 128 characters.' : 'Please enter your password.';
  }
  if (Object.keys(errors).length) throw new HttpError(400, 'Please fix the highlighted fields.', errors);
}

// POST /api/auth/signup
export async function signup(req, res) {
  const body = req.body ?? {};
  validateCredentials(body, { requireName: true });

  const email = body.email.trim().toLowerCase();
  if (await User.exists({ email })) {
    throw new HttpError(409, 'An account with this email already exists.', {
      email: 'This email is already registered. Try signing in.',
    });
  }

  const passwordHash = await bcrypt.hash(body.password, 12);
  const user = await User.create({ name: body.name.trim(), email, passwordHash });
  res.status(201).json({ token: signToken(user), user: user.toPublic() });
}

// POST /api/auth/signin
export async function signin(req, res) {
  const body = req.body ?? {};
  validateCredentials(body, { requireName: false });

  const user = await User.findOne({ email: body.email.trim().toLowerCase() }).select('+passwordHash');
  const valid = await bcrypt.compare(body.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) throw new HttpError(401, 'Invalid email or password.');

  res.json({ token: signToken(user), user: user.toPublic() });
}

// GET /api/auth/me
export function me(req, res) {
  res.json({ user: req.user.toPublic() });
}

// POST /api/auth/logout — JWTs are stateless; the client discards its token.
export function logout(_req, res) {
  res.json({ message: 'Signed out.' });
}

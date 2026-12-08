// Loads and validates environment variables in one place so the rest of the
// app can import a frozen, typed config object.
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Project variables live in the repo root's .env.development.local; a local
// backend/.env can still override them.
dotenv.config({
  path: [path.join(backendDir, '.env'), path.join(backendDir, '..', '.env.development.local')],
  quiet: true,
});

const isProd = process.env.NODE_ENV === 'production';

let jwtSecret = process.env.SECRET;
if (!jwtSecret) {
  if (isProd) {
    throw new Error('SECRET must be set in production.');
  }
  // Dev only: a random per-process secret. Tokens become invalid on restart,
  // which is harmless for local development and never weakens production.
  jwtSecret = crypto.randomBytes(48).toString('hex');
  console.warn('[env] SECRET is not set. Using a random secret for this dev session.');
}

const mongoUri = process.env.MONGODB_CONNECTION_STRING || '';
if (isProd && !mongoUri) {
  throw new Error('MONGODB_CONNECTION_STRING must be set in production.');
}

export const env = Object.freeze({
  isProd,
  port: Number(process.env.PORT) || 5000,
  mongoUri,
  jwtSecret,
  jwtExpiresIn: '7d',
  geminiApiKey: process.env.key || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
});

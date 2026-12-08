// Small, dependency-free input validators shared by controllers.
import { HttpError } from './httpError.js';

const OBJECT_ID_RE = /^[a-f\d]{24}$/i;

export const isObjectId = (value) => typeof value === 'string' && OBJECT_ID_RE.test(value);

export function assertObjectId(value, label = 'id') {
  if (!isObjectId(value)) throw new HttpError(400, `Invalid ${label}.`);
  return value;
}

/** Validates an optional string field and returns it trimmed (or undefined). */
export function optionalString(value, { field, max, trim = true }) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw new HttpError(400, `${field} must be text.`);
  const result = trim ? value.trim() : value;
  if (result.length > max) throw new HttpError(400, `${field} must be at most ${max} characters.`);
  return result;
}

/** Normalizes tags: lowercase, trimmed, unique, max 10 tags of 30 chars. */
export function normalizeTags(tags) {
  if (!Array.isArray(tags)) throw new HttpError(400, 'Tags must be a list.');
  const cleaned = [];
  for (const tag of tags) {
    if (typeof tag !== 'string') throw new HttpError(400, 'Each tag must be text.');
    const value = tag.trim().toLowerCase().replace(/^#/, '');
    if (!value) continue;
    if (value.length > 30) throw new HttpError(400, 'Tags must be at most 30 characters.');
    if (!cleaned.includes(value)) cleaned.push(value);
  }
  if (cleaned.length > 10) throw new HttpError(400, 'A note can have at most 10 tags.');
  return cleaned;
}

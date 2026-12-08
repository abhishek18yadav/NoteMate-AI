// Retrieves the user's notes most relevant to a chat question using the
// MongoDB text index, optional date filtering, and a recency fallback.
import { Note } from '../models/Note.js';

const DAY = 24 * 60 * 60 * 1000;

const STOP_WORDS = new Set(
  (
    'a an the and or but if of to in on at by for with about from into over after before is are was were be ' +
    'been being do does did have has had i me my mine we our you your he she it its they them their this that ' +
    'these those what which who whom when where why how can could should would will shall may might must ' +
    'any some all not no yes please tell show give find list note notes wrote write written say said ' +
    'anything something there here than then also just did know'
  ).split(' '),
);

const TIME_WORDS = /\b(today|yesterday|this|last|past|previous|week|weeks|month|months|days?|recent|recently|\d+)\b/g;

const startOfDay = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

/** Detects simple relative time phrases and returns a { from, to } range. */
export function parseTimeRange(text, now = new Date()) {
  const t = text.toLowerCase();
  const today = startOfDay(now);
  const daysAgo = (n) => new Date(today.getTime() - n * DAY);

  if (/\btoday\b/.test(t)) return { from: today, to: now };
  if (/\byesterday\b/.test(t)) return { from: daysAgo(1), to: today };

  const lastN = t.match(/\b(?:last|past)\s+(\d{1,3})\s+days?\b/);
  if (lastN) return { from: daysAgo(Number(lastN[1])), to: now };

  if (/\bthis week\b/.test(t)) return { from: daysAgo((today.getDay() + 6) % 7), to: now };
  if (/\b(?:last|past|previous) week\b/.test(t) || /\brecent(?:ly)?\b/.test(t)) return { from: daysAgo(7), to: now };
  if (/\bthis month\b/.test(t)) return { from: new Date(today.getFullYear(), today.getMonth(), 1), to: now };
  if (/\b(?:last|past|previous) month\b/.test(t)) return { from: daysAgo(30), to: now };
  return null;
}

/** Turns a question into meaningful search keywords. */
export function extractKeywords(text) {
  const words = text
    .toLowerCase()
    .replace(TIME_WORDS, ' ')
    .split(/[^\p{L}\p{N}-]+/u)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
  return [...new Set(words)].slice(0, 12);
}

export async function findRelevantNotes(userId, question, limit = 6) {
  const range = parseTimeRange(question);
  const filter = { userId, ...(range && { updatedAt: { $gte: range.from, $lte: range.to } }) };
  const keywords = extractKeywords(question);

  let notes = [];
  if (keywords.length) {
    notes = await Note.find({ ...filter, $text: { $search: keywords.join(' ') } }, { score: { $meta: 'textScore' } })
      .sort({ score: { $meta: 'textScore' } })
      .limit(limit)
      .lean();
  }

  // Time-scoped question with no keyword hits: use everything in that range.
  if (!notes.length && range) {
    notes = await Note.find(filter).sort({ updatedAt: -1 }).limit(limit).lean();
  }

  // Final fallback: the most recent notes.
  if (!notes.length) {
    notes = await Note.find({ userId }).sort({ updatedAt: -1 }).limit(limit).lean();
  }

  return notes;
}

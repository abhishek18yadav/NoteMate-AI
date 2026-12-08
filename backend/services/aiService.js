// Every call to Gemini lives here. The API key is read from the server
// environment only and is never sent to the browser.
import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

const MAX_NOTE_CHARS = 12000; // single-note actions
const MAX_CONTEXT_CHARS = 14000; // all notes combined for chat
const MAX_CHARS_PER_CONTEXT_NOTE = 3000;

let client = null;

function getClient() {
  if (!env.geminiApiKey) {
    throw new HttpError(
      503,
      "The AI assistant isn't set up yet. Add GEMINI_API_KEY to backend/.env and restart the server.",
    );
  }
  client ??= new GoogleGenAI({ apiKey: env.geminiApiKey });
  return client;
}

const truncate = (text, max) => (text.length > max ? `${text.slice(0, max)}\n…[truncated]` : text);

/** Maps SDK/network errors to friendly, user-safe messages. */
function toFriendlyError(err) {
  const status = err?.status ?? err?.code;
  console.error('[ai] Gemini request failed:', status, err?.message);
  if (status === 429) {
    return new HttpError(429, 'The AI service is busy (rate limit reached). Please wait a moment and try again.');
  }
  if (status === 401 || status === 403) {
    return new HttpError(503, 'The AI API key is invalid or lacks access. Check GEMINI_API_KEY.');
  }
  if (status === 404) {
    return new HttpError(503, `The AI model "${env.geminiModel}" was not found. Check GEMINI_MODEL.`);
  }
  if (status === 400) {
    return new HttpError(502, 'The AI service could not process this request. Try shortening the note.');
  }
  return new HttpError(502, "Couldn't reach the AI assistant right now. Please try again.");
}

async function generate({ system, prompt, json = false, temperature = 0.3 }) {
  const ai = getClient();
  let response;
  try {
    response = await ai.models.generateContent({
      model: env.geminiModel,
      contents: prompt,
      config: {
        systemInstruction: system,
        temperature,
        ...(json && { responseMimeType: 'application/json' }),
      },
    });
  } catch (err) {
    throw toFriendlyError(err);
  }

  const text = response?.text?.trim();
  if (!text) throw new HttpError(502, 'The assistant returned an empty response. Please try again.');
  return text;
}

/** Parses model JSON output, tolerating accidental ```json fences. */
function parseJson(text) {
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    throw new HttpError(502, 'The assistant replied in an unexpected format. Please try again.');
  }
}

const cleanLine = (value) =>
  String(value)
    .replace(/^\s*(?:[-*•]|\d+[.)]|\[\s?\])\s*/, '')
    .trim();

function describeNote(note) {
  const tags = note.tags?.length ? note.tags.join(', ') : 'none';
  return `Title: ${note.title}\nTags: ${tags}\n\n${note.content}`;
}

/** Returns exactly up to 3 summary bullet strings. */
export async function summarizeNote(note) {
  const text = await generate({
    json: true,
    system:
      'You summarize personal notes. Respond with JSON only: an array of exactly 3 short bullet strings ' +
      '(each under 25 words). Use only information found in the note. Do not add bullet symbols.',
    prompt: truncate(describeNote(note), MAX_NOTE_CHARS),
  });

  const parsed = parseJson(text);
  const bullets = (Array.isArray(parsed) ? parsed : [])
    .filter((b) => typeof b === 'string')
    .map(cleanLine)
    .filter(Boolean)
    .slice(0, 3);

  if (!bullets.length) throw new HttpError(502, "The assistant couldn't summarize this note. Please try again.");
  return bullets;
}

/** Returns a de-duplicated list of short task strings found in the note. */
export async function extractTasks(note) {
  const text = await generate({
    json: true,
    temperature: 0.2,
    system:
      'You extract actionable to-do items from messy personal notes. Respond with JSON only: an array of ' +
      'short, imperative task strings (each under 15 words), e.g. ["Email Sam the draft"]. ' +
      'Only include real tasks stated or clearly implied in the note. Return [] if there are none.',
    prompt: truncate(describeNote(note), MAX_NOTE_CHARS),
  });

  const parsed = parseJson(text);
  if (!Array.isArray(parsed)) {
    throw new HttpError(502, 'The assistant replied in an unexpected format. Please try again.');
  }

  const seen = new Set();
  const tasks = [];
  for (const item of parsed) {
    if (typeof item !== 'string') continue;
    const task = cleanLine(item).slice(0, 300);
    const key = task.toLowerCase();
    if (!task || seen.has(key)) continue;
    seen.add(key);
    tasks.push(task);
    if (tasks.length >= 25) break;
  }
  return tasks;
}

/**
 * Answers a question grounded only in the provided notes.
 * Returns { answer, sourceNotes } where sourceNotes are the notes the model cited.
 */
export async function chatWithNotes({ question, notes, history = [] }) {
  let budget = MAX_CONTEXT_CHARS;
  const included = [];
  const blocks = [];
  for (const note of notes) {
    if (budget <= 0) break;
    const body = truncate(note.content || '', Math.min(MAX_CHARS_PER_CONTEXT_NOTE, budget));
    const updated = new Date(note.updatedAt).toISOString().slice(0, 10);
    const tags = note.tags?.length ? note.tags.join(', ') : 'none';
    blocks.push(`[Note ${included.length + 1}] Title: ${note.title} | Tags: ${tags} | Last updated: ${updated}\n${body}`);
    included.push(note);
    budget -= body.length;
  }

  const recent = history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${truncate(m.content, 600)}`)
    .join('\n');

  const prompt = [
    `Today's date: ${new Date().toISOString().slice(0, 10)}`,
    `USER NOTES:\n${blocks.join('\n\n---\n\n') || '(no notes)'}`,
    recent && `RECENT CONVERSATION:\n${recent}`,
    `QUESTION: ${question}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const text = await generate({
    json: true,
    system:
      "Answer only using the user's notes provided. If the answer is not in the notes, say you could not find it. " +
      'Be concise and friendly. Mention the titles of the notes you used. ' +
      'Respond with JSON only in the form {"answer": string, "sources": number[]} where sources are the ' +
      '[Note N] numbers you actually used (empty if none).',
    prompt,
  });

  const parsed = parseJson(text);
  const answer = typeof parsed?.answer === 'string' ? parsed.answer.trim() : '';
  if (!answer) throw new HttpError(502, 'The assistant returned an empty answer. Please try again.');

  const sourceNotes = (Array.isArray(parsed.sources) ? parsed.sources : [])
    .map((n) => included[Number(n) - 1])
    .filter((note, i, arr) => note && arr.indexOf(note) === i);

  return { answer, sourceNotes };
}

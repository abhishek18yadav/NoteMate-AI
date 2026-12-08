// POST /api/assistant — one entry point for all AI actions:
//   { action: "summarize" | "extract_tasks", noteId }
//   { action: "chat", message }
// Every action stores the exchange in ChatHistory and returns { messages, ... }.
import { ChatHistory, serializeMessage } from '../models/ChatHistory.js';
import { Note } from '../models/Note.js';
import { Todo } from '../models/Todo.js';
import { chatWithNotes, extractTasks, summarizeNote } from '../services/aiService.js';
import { findRelevantNotes } from '../services/noteSearch.js';
import { HttpError } from '../utils/httpError.js';
import { assertObjectId, optionalString } from '../utils/validate.js';

const MAX_MESSAGE_CHARS = 2000;

async function loadNoteForAction(req) {
  const noteId = assertObjectId(req.body?.noteId, 'note id');
  const note = await Note.findOne({ _id: noteId, userId: req.user._id }).lean();
  if (!note) throw new HttpError(404, 'Note not found.');
  if (!note.content?.trim()) throw new HttpError(400, 'This note is empty. Add some content first.');
  return note;
}

/** Saves a user + assistant message pair and returns them serialized. */
async function saveExchange(userId, { question, answer, kind, notes }) {
  const relatedNoteIds = notes.map((n) => n._id);
  const [userDoc, assistantDoc] = await ChatHistory.create([
    { userId, role: 'user', content: question, kind, relatedNoteIds },
    { userId, role: 'assistant', content: answer.slice(0, 20000), kind, relatedNoteIds },
  ]);
  return [serializeMessage(userDoc, notes), serializeMessage(assistantDoc, notes)];
}

async function handleSummarize(req) {
  const note = await loadNoteForAction(req);
  const bullets = await summarizeNote(note);
  const messages = await saveExchange(req.user._id, {
    question: `Summarize "${note.title}"`,
    answer: bullets.map((b) => `• ${b}`).join('\n'),
    kind: 'summary',
    notes: [note],
  });
  return { messages, summary: bullets };
}

async function handleExtractTasks(req) {
  const note = await loadNoteForAction(req);
  const tasks = await extractTasks(note);

  // Skip tasks the user already has (case-insensitive).
  const existing = await Todo.find({ userId: req.user._id }, { text: 1 }).lean();
  const known = new Set(existing.map((t) => t.text.trim().toLowerCase()));
  const fresh = tasks.filter((text) => !known.has(text.toLowerCase()));

  const added = fresh.length
    ? await Todo.insertMany(fresh.map((text) => ({ userId: req.user._id, text, sourceNoteId: note._id })))
    : [];
  const skipped = tasks.length - added.length;

  let answer;
  if (!tasks.length) answer = `I couldn't find any action items in "${note.title}".`;
  else if (!added.length) answer = `All ${tasks.length} tasks from "${note.title}" are already on your to-do list.`;
  else {
    answer =
      `Added ${added.length} task${added.length === 1 ? '' : 's'} from "${note.title}" to your to-do list:\n` +
      added.map((t) => `• ${t.text}`).join('\n') +
      (skipped ? `\n\n(${skipped} duplicate${skipped === 1 ? '' : 's'} skipped.)` : '');
  }

  const messages = await saveExchange(req.user._id, {
    question: `Extract tasks from "${note.title}"`,
    answer,
    kind: 'tasks',
    notes: [note],
  });
  return { messages, added, skipped };
}

async function handleChat(req) {
  const question = optionalString(req.body?.message, { field: 'Message', max: MAX_MESSAGE_CHARS });
  if (!question) throw new HttpError(400, 'Please type a question.');

  const notes = await findRelevantNotes(req.user._id, question);

  let answer;
  let usedNotes = [];
  if (!notes.length) {
    // No need to call the AI when there's nothing to ground the answer in.
    answer = "You don't have any notes yet, so I couldn't find an answer. Create a note and ask me again!";
  } else {
    const history = await ChatHistory.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(6).lean();
    const result = await chatWithNotes({ question, notes, history: history.reverse() });
    answer = result.answer;
    usedNotes = result.sourceNotes;
  }

  const messages = await saveExchange(req.user._id, { question, answer, kind: 'chat', notes: usedNotes });
  return { messages };
}

const handlers = {
  summarize: handleSummarize,
  extract_tasks: handleExtractTasks,
  chat: handleChat,
};

export async function runAssistant(req, res) {
  const action = req.body?.action;
  const handler = Object.hasOwn(handlers, action) ? handlers[action] : null;
  if (!handler) throw new HttpError(400, 'Unknown action. Use "summarize", "extract_tasks", or "chat".');
  res.json({ action, ...(await handler(req)) });
}

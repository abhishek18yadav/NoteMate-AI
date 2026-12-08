import { Note } from '../models/Note.js';
import { Todo } from '../models/Todo.js';
import { HttpError } from '../utils/httpError.js';
import { assertObjectId, normalizeTags, optionalString } from '../utils/validate.js';

/** Allowlist of writable note fields; anything else in the body is ignored. */
function pickNoteFields(body = {}) {
  const fields = {};
  const title = optionalString(body.title, { field: 'Title', max: 200 });
  if (title !== undefined) fields.title = title || 'Untitled';
  const content = optionalString(body.content, { field: 'Content', max: 50000, trim: false });
  if (content !== undefined) fields.content = content;
  if (body.tags !== undefined) fields.tags = normalizeTags(body.tags);
  return fields;
}

async function findOwnedNote(req) {
  const id = assertObjectId(req.params.id, 'note id');
  const note = await Note.findOne({ _id: id, userId: req.user._id });
  if (!note) throw new HttpError(404, 'Note not found.');
  return note;
}

// GET /api/notes
export async function listNotes(req, res) {
  const notes = await Note.find({ userId: req.user._id }).sort({ updatedAt: -1 }).limit(500).lean();
  res.json({ notes });
}

// POST /api/notes
export async function createNote(req, res) {
  const note = await Note.create({ ...pickNoteFields(req.body), userId: req.user._id });
  res.status(201).json({ note });
}

// GET /api/notes/:id
export async function getNote(req, res) {
  res.json({ note: await findOwnedNote(req) });
}

// PUT /api/notes/:id
export async function updateNote(req, res) {
  const note = await findOwnedNote(req);
  note.set(pickNoteFields(req.body));
  await note.save();
  res.json({ note });
}

// DELETE /api/notes/:id — linked to-dos are kept but unlinked.
export async function deleteNote(req, res) {
  const note = await findOwnedNote(req);
  await note.deleteOne();
  await Todo.updateMany({ userId: req.user._id, sourceNoteId: note._id }, { $set: { sourceNoteId: null } });
  res.json({ message: 'Note deleted.', id: note._id });
}

import { Note } from '../models/Note.js';
import { Todo } from '../models/Todo.js';
import { HttpError } from '../utils/httpError.js';
import { assertObjectId, optionalString } from '../utils/validate.js';

function requireText(value) {
  const text = optionalString(value, { field: 'Task', max: 300 });
  if (!text) throw new HttpError(400, 'Task text is required.', { text: 'Please enter a task.' });
  return text;
}

async function findOwnedTodo(req) {
  const id = assertObjectId(req.params.id, 'to-do id');
  const todo = await Todo.findOne({ _id: id, userId: req.user._id });
  if (!todo) throw new HttpError(404, 'To-do not found.');
  return todo;
}

// GET /api/todos — open items first, newest first.
export async function listTodos(req, res) {
  const todos = await Todo.find({ userId: req.user._id }).sort({ done: 1, createdAt: -1 }).limit(1000).lean();
  res.json({ todos });
}

// POST /api/todos
export async function createTodo(req, res) {
  const body = req.body ?? {};
  const data = { userId: req.user._id, text: requireText(body.text) };

  if (body.sourceNoteId) {
    const noteId = assertObjectId(body.sourceNoteId, 'note id');
    // Only allow linking to the user's own notes.
    if (!(await Note.exists({ _id: noteId, userId: req.user._id }))) throw new HttpError(404, 'Note not found.');
    data.sourceNoteId = noteId;
  }

  const todo = await Todo.create(data);
  res.status(201).json({ todo });
}

// PUT /api/todos/:id — only `text` and `done` are writable.
export async function updateTodo(req, res) {
  const body = req.body ?? {};
  const todo = await findOwnedTodo(req);

  if (body.text !== undefined) todo.text = requireText(body.text);
  if (body.done !== undefined) {
    if (typeof body.done !== 'boolean') throw new HttpError(400, '`done` must be true or false.');
    todo.done = body.done;
  }

  await todo.save();
  res.json({ todo });
}

// DELETE /api/todos/:id
export async function deleteTodo(req, res) {
  const todo = await findOwnedTodo(req);
  await todo.deleteOne();
  res.json({ message: 'To-do deleted.', id: todo._id });
}

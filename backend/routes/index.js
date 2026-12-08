// All API routes. Everything except sign up / sign in requires a valid JWT.
import { Router } from 'express';
import * as assistant from '../controllers/assistantController.js';
import * as auth from '../controllers/authController.js';
import * as chat from '../controllers/chatController.js';
import * as notes from '../controllers/notesController.js';
import * as todos from '../controllers/todosController.js';
import { requireAuth } from '../middleware/auth.js';
import { assistantLimiter, authLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.get('/health', (_req, res) => res.json({ ok: true }));

// Auth
router.post('/auth/signup', authLimiter, auth.signup);
router.post('/auth/signin', authLimiter, auth.signin);
router.post('/auth/logout', requireAuth, auth.logout);
router.get('/auth/me', requireAuth, auth.me);

// Notes
router.get('/notes', requireAuth, notes.listNotes);
router.post('/notes', requireAuth, notes.createNote);
router.get('/notes/:id', requireAuth, notes.getNote);
router.put('/notes/:id', requireAuth, notes.updateNote);
router.delete('/notes/:id', requireAuth, notes.deleteNote);

// To-dos
router.get('/todos', requireAuth, todos.listTodos);
router.post('/todos', requireAuth, todos.createTodo);
router.put('/todos/:id', requireAuth, todos.updateTodo);
router.delete('/todos/:id', requireAuth, todos.deleteTodo);

// Assistant + chat history
router.post('/assistant', requireAuth, assistantLimiter, assistant.runAssistant);
router.get('/chat/history', requireAuth, chat.getHistory);
router.delete('/chat/history', requireAuth, chat.clearHistory);

export default router;

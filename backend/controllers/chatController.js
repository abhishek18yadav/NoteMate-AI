import { ChatHistory, serializeMessage } from '../models/ChatHistory.js';

// GET /api/chat/history — latest 100 messages, oldest first.
export async function getHistory(req, res) {
  const docs = await ChatHistory.find({ userId: req.user._id })
    .sort({ createdAt: -1, _id: -1 })
    .limit(100)
    .populate({ path: 'relatedNoteIds', select: 'title', match: { userId: req.user._id } })
    .lean();

  res.json({ messages: docs.reverse().map((doc) => serializeMessage(doc)) });
}

// DELETE /api/chat/history
export async function clearHistory(req, res) {
  const { deletedCount } = await ChatHistory.deleteMany({ userId: req.user._id });
  res.json({ message: 'Chat cleared.', deletedCount });
}

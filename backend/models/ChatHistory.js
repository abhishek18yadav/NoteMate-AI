import mongoose from 'mongoose';

const chatHistorySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true, maxlength: 20000 },
    // What produced the message, so the UI can render it appropriately.
    kind: { type: String, enum: ['chat', 'summary', 'tasks'], default: 'chat' },
    relatedNoteIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Note' }],
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

chatHistorySchema.index({ userId: 1, createdAt: -1 });

/** Client-facing shape. `notes` maps note id -> title for source citations. */
export function serializeMessage(doc, notes = []) {
  const titles = new Map(notes.map((n) => [String(n._id), n.title]));
  return {
    id: doc._id,
    role: doc.role,
    content: doc.content,
    kind: doc.kind,
    createdAt: doc.createdAt,
    sources: (doc.relatedNoteIds || [])
      .map((ref) => {
        // Supports both populated docs and raw ids.
        const id = String(ref?._id ?? ref);
        const title = ref?.title ?? titles.get(id);
        return title === undefined ? null : { id, title };
      })
      .filter(Boolean),
  };
}

export const ChatHistory = mongoose.model('ChatHistory', chatHistorySchema);

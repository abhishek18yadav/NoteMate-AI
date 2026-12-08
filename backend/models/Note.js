import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, trim: true, maxlength: 200, default: 'Untitled' },
    content: { type: String, maxlength: 50000, default: '' },
    tags: { type: [String], default: [] },
  },
  { timestamps: true },
);

// Full-text index used by "Chat with Notes" retrieval. Titles weigh most.
noteSchema.index(
  { title: 'text', content: 'text', tags: 'text' },
  { name: 'note_text', weights: { title: 5, tags: 3, content: 1 } },
);
noteSchema.index({ userId: 1, updatedAt: -1 });

export const Note = mongoose.model('Note', noteSchema);

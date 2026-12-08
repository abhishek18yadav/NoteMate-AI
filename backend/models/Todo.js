import mongoose from 'mongoose';

const todoSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    text: { type: String, required: true, trim: true, maxlength: 300 },
    done: { type: Boolean, default: false },
    // Set when the task was extracted from a note by the assistant.
    sourceNoteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Note', default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const Todo = mongoose.model('Todo', todoSchema);

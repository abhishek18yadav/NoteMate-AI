import { ListChecks, NotebookPen, Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import { timeAgo } from '../utils/format.js';
import Spinner from './Spinner.jsx';

/** Controlled editor for the selected (or new) note, with AI actions. */
export default function NoteEditor({
  draft,
  onChange,
  isNew,
  dirty,
  saving,
  updatedAt,
  aiBusy,
  onSave,
  onDelete,
  onSummarize,
  onExtractTasks,
}) {
  const update = (field) => (e) => onChange({ ...draft, [field]: e.target.value });
  const hasContent = draft.content.trim().length > 0;

  function handleKeyDown(e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      if (dirty && !saving) onSave();
    }
  }

  return (
    <section aria-label="Note editor" className="card flex flex-col" onKeyDown={handleKeyDown}>
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
        <button
          type="button"
          className="btn-ai"
          onClick={onSummarize}
          disabled={!hasContent || Boolean(aiBusy)}
          title={hasContent ? 'Summarize this note in 3 bullets' : 'Add content to summarize'}
        >
          {aiBusy === 'summarize' ? <Spinner label="Summarizing" /> : <Sparkles className="size-4" aria-hidden="true" />}
          Summarize
        </button>
        <button
          type="button"
          className="btn-ai"
          onClick={onExtractTasks}
          disabled={!hasContent || Boolean(aiBusy)}
          title={hasContent ? 'Turn action items into to-dos' : 'Add content to extract tasks'}
        >
          {aiBusy === 'extract_tasks' ? (
            <Spinner label="Extracting tasks" />
          ) : (
            <ListChecks className="size-4" aria-hidden="true" />
          )}
          Extract tasks
        </button>

        <div className="ml-auto flex items-center gap-2">
          <span className="hidden text-xs text-muted sm:inline" aria-live="polite">
            {dirty ? 'Unsaved changes' : isNew ? 'New note' : updatedAt ? `Saved ${timeAgo(updatedAt).toLowerCase()}` : ''}
          </span>
          <button type="button" className="btn-danger px-2.5" onClick={onDelete} aria-label="Delete note">
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
          <button type="button" className="btn-primary" onClick={() => onSave()} disabled={!dirty || saving}>
            {saving ? <Spinner label="Saving" /> : <Save className="size-4" aria-hidden="true" />}
            Save
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 p-4 md:p-6">
        <label htmlFor="note-title" className="sr-only">
          Title
        </label>
        <input
          id="note-title"
          className="w-full bg-transparent font-display text-2xl font-bold text-ink placeholder:text-muted/50 focus:outline-none"
          placeholder="Untitled"
          maxLength={200}
          value={draft.title}
          onChange={update('title')}
        />

        <div className="flex items-center gap-2">
          <label htmlFor="note-tags" className="shrink-0 text-xs font-medium text-muted">
            Tags
          </label>
          <input
            id="note-tags"
            className="w-full bg-transparent text-sm text-primary placeholder:text-muted/60 focus:outline-none"
            placeholder="work, ideas, meeting (comma separated)"
            value={draft.tagsText}
            onChange={update('tagsText')}
          />
        </div>

        <label htmlFor="note-content" className="sr-only">
          Note content
        </label>
        <textarea
          id="note-content"
          className="min-h-72 w-full resize-y border-t border-line bg-transparent pt-4 text-base leading-relaxed text-ink placeholder:text-muted/60 focus:outline-none"
          placeholder="Start writing… meeting notes, ideas, a brain dump. The assistant can summarize it or pull out tasks."
          maxLength={50000}
          value={draft.content}
          onChange={update('content')}
        />
      </div>
    </section>
  );
}

export function EditorEmptyState({ onCreate, hasNotes }) {
  return (
    <section className="card flex flex-col items-center gap-4 px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
        <NotebookPen className="size-6" aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-xl font-bold text-balance">
          {hasNotes ? 'Pick a note to keep going' : 'Write your first note'}
        </h2>
        <p className="max-w-sm text-sm leading-relaxed text-muted text-pretty">
          Jot anything down. Then let the assistant summarize it, turn it into tasks, or answer questions about it.
        </p>
      </div>
      <button type="button" className="btn-primary" onClick={onCreate}>
        <Plus className="size-4" aria-hidden="true" />
        New note
      </button>
    </section>
  );
}

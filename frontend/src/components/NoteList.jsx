import { Plus, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { cx, timeAgo } from '../utils/format.js';
import Spinner from './Spinner.jsx';

/** Sidebar: search, tag filter and the list of notes. */
export default function NoteList({ notes, loading, selectedId, onSelect, onCreate, onClose }) {
  const [query, setQuery] = useState('');
  const [activeTag, setActiveTag] = useState(null);

  const allTags = useMemo(() => [...new Set(notes.flatMap((n) => n.tags))].sort(), [notes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((note) => {
      if (activeTag && !note.tags.includes(activeTag)) return false;
      if (!q) return true;
      return (
        note.title.toLowerCase().includes(q) ||
        note.content.toLowerCase().includes(q) ||
        note.tags.some((t) => t.includes(q))
      );
    });
  }, [notes, query, activeTag]);

  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex flex-col gap-3 border-b border-line p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold">Notes</h2>
          <div className="flex items-center gap-1">
            <button type="button" className="btn-primary px-2.5 py-1.5" onClick={onCreate}>
              <Plus className="size-4" aria-hidden="true" />
              New
            </button>
            <button type="button" className="btn-ghost px-2 md:hidden" onClick={onClose} aria-label="Close notes list">
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <label htmlFor="note-search" className="sr-only">
            Search notes
          </label>
          <input
            id="note-search"
            type="search"
            className="input pl-9"
            placeholder="Search notes"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {allTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by tag">
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                aria-pressed={activeTag === tag}
                onClick={() => setActiveTag((t) => (t === tag ? null : tag))}
                className={cx(
                  'rounded-full border px-2.5 py-0.5 text-xs transition-colors',
                  activeTag === tag
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-line text-muted hover:border-primary/40 hover:text-ink',
                )}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      <nav aria-label="Your notes" className="min-h-0 flex-1 overflow-y-auto p-2">
        {loading ? (
          <div className="flex justify-center p-6 text-primary">
            <Spinner label="Loading notes" />
          </div>
        ) : filtered.length === 0 ? (
          <p className="px-3 py-8 text-center text-sm leading-relaxed text-muted">
            {notes.length ? 'No notes match your search.' : 'No notes yet. Create your first one!'}
          </p>
        ) : (
          <ul className="flex flex-col gap-1">
            {filtered.map((note) => {
              const active = note._id === selectedId;
              return (
                <li key={note._id}>
                  <button
                    type="button"
                    onClick={() => onSelect(note)}
                    aria-current={active ? 'true' : undefined}
                    className={cx(
                      'flex w-full flex-col gap-1 rounded-xl px-3 py-2.5 text-left transition-colors',
                      active ? 'bg-primary-soft' : 'hover:bg-canvas',
                    )}
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <span className={cx('truncate text-sm font-semibold', active && 'text-primary-strong')}>
                        {note.title || 'Untitled'}
                      </span>
                      <span className="shrink-0 text-xs text-muted">{timeAgo(note.updatedAt)}</span>
                    </span>
                    <span className="line-clamp-2 text-xs leading-relaxed text-muted">
                      {note.content.trim() || 'Empty note'}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </nav>
    </div>
  );
}

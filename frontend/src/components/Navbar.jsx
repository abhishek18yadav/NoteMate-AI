import { LogOut, Menu, NotebookPen, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { cx } from '../utils/format.js';

export default function Navbar({ onToggleSidebar, assistantOpen, onToggleAssistant }) {
  const { user, logout } = useAuth();

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface px-3 md:px-5">
      <div className="flex items-center gap-2">
        <button type="button" className="btn-ghost px-2 md:hidden" onClick={onToggleSidebar} aria-label="Open notes list">
          <Menu className="size-5" aria-hidden="true" />
        </button>
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-on-primary">
          <NotebookPen className="size-4" aria-hidden="true" />
        </span>
        <span className="font-display text-lg font-bold tracking-tight">
          NoteMate <span className="text-primary">AI</span>
        </span>
      </div>

      <div className="flex items-center gap-1 sm:gap-2">
        <button
          type="button"
          onClick={onToggleAssistant}
          aria-pressed={assistantOpen}
          className={cx('btn', assistantOpen ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-accent-soft hover:text-accent')}
        >
          <Sparkles className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Assistant</span>
          <span className="sr-only sm:hidden">Toggle assistant</span>
        </button>
        <span className="hidden max-w-40 truncate px-2 text-sm text-muted sm:inline" title={user?.email}>
          {user?.name}
        </span>
        <button type="button" className="btn-ghost" onClick={logout}>
          <LogOut className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Log out</span>
          <span className="sr-only sm:hidden">Log out</span>
        </button>
      </div>
    </header>
  );
}

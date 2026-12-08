import { FileText, Sparkles, TextQuote } from 'lucide-react';
import { cx } from '../utils/format.js';
import Spinner from './Spinner.jsx';

/** One chat bubble. Assistant summaries get an "Append to note" action. */
export default function ChatMessage({ message, onOpenNote, onAppendSummary }) {
  const isUser = message.role === 'user';
  const canAppend = !isUser && message.kind === 'summary' && message.sources.length > 0;

  if (isUser) {
    return (
      <li className="flex justify-end">
        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-sm leading-relaxed whitespace-pre-wrap text-on-primary">
          {message.content}
        </p>
      </li>
    );
  }

  return (
    <li className="flex gap-2.5">
      <AssistantAvatar />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="rounded-2xl rounded-tl-md border border-line bg-surface px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words">
          {message.content}
        </div>

        {(message.sources.length > 0 || canAppend) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {message.sources.map((source) => (
              <button
                key={source.id}
                type="button"
                onClick={() => onOpenNote(source.id)}
                className="inline-flex max-w-full items-center gap-1 rounded-full border border-line bg-canvas px-2 py-0.5 text-xs text-muted hover:border-primary/40 hover:text-primary"
              >
                <FileText className="size-3 shrink-0" aria-hidden="true" />
                <span className="truncate">{source.title}</span>
              </button>
            ))}
            {canAppend && (
              <button
                type="button"
                onClick={() => onAppendSummary(message)}
                className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent hover:bg-accent/15"
              >
                <TextQuote className="size-3" aria-hidden="true" />
                Append to note
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

export function PendingMessage({ text }) {
  return (
    <>
      {text && (
        <li className="flex justify-end">
          <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary/80 px-3.5 py-2 text-sm leading-relaxed whitespace-pre-wrap text-on-primary">
            {text}
          </p>
        </li>
      )}
      <li className="flex gap-2.5">
        <AssistantAvatar />
        <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-line bg-surface px-3.5 py-2.5 text-sm text-muted">
          <Spinner label="Assistant is thinking" className="text-accent" />
          Reading your notes…
        </div>
      </li>
    </>
  );
}

function AssistantAvatar() {
  return (
    <span className={cx('flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent')}>
      <Sparkles className="size-3.5" aria-hidden="true" />
    </span>
  );
}

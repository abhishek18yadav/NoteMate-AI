import { ArrowUp, Eraser, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import useSWR from 'swr';
import { isComposing } from '../utils/format.js';
import ChatMessage, { PendingMessage } from './ChatMessage.jsx';
import Spinner from './Spinner.jsx';

const SUGGESTIONS = ['What did I write last week?', 'What are my open ideas?', 'Summarize my meeting notes'];

/** Chat with your notes. History is loaded when the panel is open. */
export default function AssistantPanel({ open, pending, busy, onSend, onClear, onClose, onOpenNote, onAppendSummary }) {
  const { data, isLoading } = useSWR(open ? '/chat/history' : null);
  const messages = data?.messages ?? [];
  const [text, setText] = useState('');
  const listRef = useRef(null);

  // Keep the newest message in view.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, pending]);

  function send(value = text) {
    const message = value.trim();
    if (!message || busy) return;
    setText('');
    onSend(message);
  }

  return (
    <div className="flex h-full flex-col bg-canvas">
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-line bg-surface px-4">
        <h2 className="flex items-center gap-2 font-display text-base font-bold">
          <Sparkles className="size-4 text-accent" aria-hidden="true" />
          Assistant
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="btn-ghost px-2 py-1.5 text-xs"
            onClick={onClear}
            disabled={!messages.length || busy}
          >
            <Eraser className="size-3.5" aria-hidden="true" />
            Clear
          </button>
          <button type="button" className="btn-ghost px-2" onClick={onClose} aria-label="Close assistant">
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4" aria-live="polite">
        {isLoading ? (
          <div className="flex justify-center p-6 text-accent">
            <Spinner label="Loading chat" />
          </div>
        ) : messages.length === 0 && !pending ? (
          <div className="flex flex-col gap-4 pt-6">
            <div className="flex flex-col gap-1">
              <p className="font-display text-lg font-bold text-balance">Ask about your notes</p>
              <p className="text-sm leading-relaxed text-muted text-pretty">
                {"I answer only from what you've written, and point you to the notes I used."}
              </p>
            </div>
            <ul className="flex flex-col gap-2">
              {SUGGESTIONS.map((s) => (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => send(s)}
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-left text-sm hover:border-accent/50 hover:text-accent"
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ul className="flex flex-col gap-4">
            {messages.map((m) => (
              <ChatMessage key={m.id} message={m} onOpenNote={onOpenNote} onAppendSummary={onAppendSummary} />
            ))}
            {pending && <PendingMessage text={pending.text} />}
          </ul>
        )}
      </div>

      <form
        className="border-t border-line bg-surface p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <div className="flex items-end gap-2 rounded-xl border border-line bg-canvas p-1.5 focus-within:border-accent/60">
          <label htmlFor="assistant-input" className="sr-only">
            Ask the assistant
          </label>
          <textarea
            id="assistant-input"
            rows={1}
            maxLength={2000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !isComposing(e)) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Ask anything about your notes…"
            className="max-h-32 min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm leading-relaxed focus:outline-none"
          />
          <button
            type="submit"
            disabled={!text.trim() || busy}
            className="btn size-9 shrink-0 rounded-lg bg-accent p-0 text-on-primary hover:bg-accent/90"
            aria-label="Send message"
          >
            {busy ? <Spinner label="Sending" /> : <ArrowUp className="size-4" aria-hidden="true" />}
          </button>
        </div>
      </form>
    </div>
  );
}

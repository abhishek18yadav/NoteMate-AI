import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import useSWR, { useSWRConfig } from 'swr';
import AssistantPanel from '../components/AssistantPanel.jsx';
import Navbar from '../components/Navbar.jsx';
import NoteEditor, { EditorEmptyState } from '../components/NoteEditor.jsx';
import NoteList from '../components/NoteList.jsx';
import TodoList from '../components/TodoList.jsx';
import api, { getErrorMessage } from '../services/api.js';
import { cx, parseTags } from '../utils/format.js';

const EMPTY_DRAFT = { title: '', content: '', tagsText: '' };
const NEW_NOTE = 'new';

const toDraft = (note) => ({ title: note.title, content: note.content, tagsText: note.tags.join(', ') });
const sameDraft = (a, b) => a.title === b.title && a.content === b.content && a.tagsText === b.tagsText;
const isDesktop = () => window.matchMedia('(min-width: 1024px)').matches;

export default function Dashboard() {
  const { mutate } = useSWRConfig();
  const { data: notesData, isLoading: notesLoading, mutate: mutateNotes } = useSWR('/notes');
  const notes = useMemo(() => notesData?.notes ?? [], [notesData]);
  const notesById = useMemo(() => new Map(notes.map((n) => [n._id, n])), [notes]);

  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [savedDraft, setSavedDraft] = useState(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(isDesktop);
  const [aiBusy, setAiBusy] = useState(null); // 'summarize' | 'extract_tasks' | 'chat'
  const [pending, setPending] = useState(null); // optimistic chat bubble

  const isNew = selectedId === NEW_NOTE;
  const selectedNote = isNew ? null : notesById.get(selectedId);
  const dirty = !sameDraft(draft, savedDraft);

  const confirmDiscard = () => !dirty || window.confirm('You have unsaved changes. Discard them?');

  function loadIntoEditor(id, nextDraft) {
    setSelectedId(id);
    setDraft(nextDraft);
    setSavedDraft(nextDraft);
  }

  function selectNote(note) {
    if (note._id === selectedId) return setSidebarOpen(false);
    if (!confirmDiscard()) return;
    loadIntoEditor(note._id, toDraft(note));
    setSidebarOpen(false);
  }

  function openNoteById(id) {
    const note = notesById.get(String(id));
    if (note) selectNote(note);
    else toast.error('That note no longer exists.');
    if (!isDesktop()) setAssistantOpen(false);
  }

  function createNote() {
    if (!confirmDiscard()) return;
    loadIntoEditor(NEW_NOTE, EMPTY_DRAFT);
    setSidebarOpen(false);
  }

  function upsertNoteInCache(note) {
    mutateNotes((cur) => ({ notes: [note, ...(cur?.notes ?? []).filter((n) => n._id !== note._id)] }), {
      revalidate: false,
    });
  }

  /** Saves the editor (or a given draft) and returns the saved note. */
  async function saveNote(nextDraft = draft, { silent = false } = {}) {
    setSaving(true);
    try {
      const payload = { title: nextDraft.title, content: nextDraft.content, tags: parseTags(nextDraft.tagsText) };
      const { data } = isNew ? await api.post('/notes', payload) : await api.put(`/notes/${selectedId}`, payload);
      upsertNoteInCache(data.note);
      loadIntoEditor(data.note._id, toDraft(data.note));
      if (!silent) toast.success('Note saved');
      return data.note;
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't save the note."));
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function deleteNote() {
    if (isNew) return loadIntoEditor(null, EMPTY_DRAFT);
    if (!window.confirm(`Delete "${selectedNote?.title || 'this note'}"? This can't be undone.`)) return;
    try {
      await api.delete(`/notes/${selectedId}`);
      mutateNotes((cur) => ({ notes: (cur?.notes ?? []).filter((n) => n._id !== selectedId) }), { revalidate: false });
      mutate('/todos'); // linked to-dos were unlinked on the server
      loadIntoEditor(null, EMPTY_DRAFT);
      toast.success('Note deleted');
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't delete the note."));
    }
  }

  /** Sends an assistant action and appends the resulting messages to chat history. */
  async function runAssistant(payload, pendingText = '') {
    setAiBusy(payload.action);
    setPending({ text: pendingText });
    try {
      const { data } = await api.post('/assistant', payload);
      await mutate(
        '/chat/history',
        (cur) => (cur ? { messages: [...cur.messages, ...data.messages] } : cur),
        { revalidate: false },
      );
      return data;
    } catch (err) {
      toast.error(getErrorMessage(err, 'The assistant ran into a problem.'), { duration: 6000 });
      return null;
    } finally {
      setAiBusy(null);
      setPending(null);
    }
  }

  /** AI actions need the latest content on the server, so save first if needed. */
  async function ensureSavedNoteId() {
    if (!isNew && !dirty) return selectedId;
    const note = await saveNote(draft, { silent: true });
    return note?._id ?? null;
  }

  async function summarize() {
    const noteId = await ensureSavedNoteId();
    if (!noteId) return;
    setAssistantOpen(true);
    await runAssistant({ action: 'summarize', noteId });
  }

  async function extractTasks() {
    const noteId = await ensureSavedNoteId();
    if (!noteId) return;
    const result = await runAssistant({ action: 'extract_tasks', noteId });
    if (!result) return;
    mutate('/todos');
    const count = result.added.length;
    if (count) toast.success(`Added ${count} task${count === 1 ? '' : 's'} to your to-dos`);
    else toast(result.skipped ? 'Those tasks are already on your list.' : 'No tasks found in this note.');
  }

  async function appendSummary(message) {
    const noteId = message.sources[0]?.id;
    const block = `\n\nSummary:\n${message.content}`;

    if (noteId === selectedId) {
      await saveNote({ ...draft, content: draft.content.trimEnd() + block }, { silent: true });
      return toast.success('Summary appended to the note');
    }

    const note = notesById.get(noteId);
    if (!note) return toast.error('That note no longer exists.');
    try {
      const { data } = await api.put(`/notes/${noteId}`, { content: note.content.trimEnd() + block });
      upsertNoteInCache(data.note);
      toast.success(`Summary appended to "${data.note.title}"`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function clearChat() {
    if (!window.confirm('Clear the whole conversation?')) return;
    try {
      await api.delete('/chat/history');
      mutate('/chat/history', { messages: [] }, { revalidate: false });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="flex h-dvh flex-col">
      <Navbar
        onToggleSidebar={() => setSidebarOpen(true)}
        assistantOpen={assistantOpen}
        onToggleAssistant={() => setAssistantOpen((o) => !o)}
      />

      <div className="relative flex min-h-0 flex-1">
        {/* Notes sidebar: drawer on mobile, docked from md up */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-30 bg-ink/30 md:hidden" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
        )}
        <aside
          className={cx(
            'fixed inset-y-0 left-0 z-40 w-72 border-r border-line transition-transform md:static md:z-auto md:translate-x-0',
            sidebarOpen ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          <NoteList
            notes={notes}
            loading={notesLoading}
            selectedId={selectedId}
            onSelect={selectNote}
            onCreate={createNote}
            onClose={() => setSidebarOpen(false)}
          />
        </aside>

        <main className="min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex max-w-3xl flex-col gap-6 p-4 md:p-6">
            {selectedId ? (
              <NoteEditor
                draft={draft}
                onChange={setDraft}
                isNew={isNew}
                dirty={dirty}
                saving={saving}
                updatedAt={selectedNote?.updatedAt}
                aiBusy={aiBusy}
                onSave={saveNote}
                onDelete={deleteNote}
                onSummarize={summarize}
                onExtractTasks={extractTasks}
              />
            ) : (
              <EditorEmptyState onCreate={createNote} hasNotes={notes.length > 0} />
            )}
            <TodoList notesById={notesById} onOpenNote={selectNote} />
          </div>
        </main>

        {/* Assistant: overlay drawer below lg, docked column on large screens */}
        {assistantOpen && (
          <div className="fixed inset-0 z-30 bg-ink/30 lg:hidden" onClick={() => setAssistantOpen(false)} aria-hidden="true" />
        )}
        <aside
          aria-label="AI assistant"
          className={cx(
            'fixed inset-y-0 right-0 z-40 w-full max-w-sm border-l border-line transition-transform lg:static lg:z-auto lg:w-96 lg:max-w-none',
            assistantOpen ? 'translate-x-0' : 'translate-x-full lg:hidden',
          )}
        >
          <AssistantPanel
            open={assistantOpen}
            pending={pending}
            busy={Boolean(aiBusy)}
            onSend={(message) => runAssistant({ action: 'chat', message }, message)}
            onClear={clearChat}
            onClose={() => setAssistantOpen(false)}
            onOpenNote={openNoteById}
            onAppendSummary={appendSummary}
          />
        </aside>
      </div>
    </div>
  );
}

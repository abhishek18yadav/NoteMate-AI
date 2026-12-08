import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import useSWR from 'swr';
import api, { getErrorMessage } from '../services/api.js';
import { cx, isComposing } from '../utils/format.js';
import Spinner from './Spinner.jsx';

const sortTodos = (todos) =>
  [...todos].sort((a, b) => Number(a.done) - Number(b.done) || new Date(b.createdAt) - new Date(a.createdAt));

/** To-do list with add, inline edit, complete and delete. Owns its SWR data. */
export default function TodoList({ notesById, onOpenNote }) {
  const { data, isLoading, mutate } = useSWR('/todos');
  const todos = data?.todos ?? [];
  const [text, setText] = useState('');
  const [adding, setAdding] = useState(false);

  const setTodos = (updater) => mutate((cur) => ({ todos: sortTodos(updater(cur?.todos ?? [])) }), { revalidate: false });

  async function addTodo(e) {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    setAdding(true);
    try {
      const { data: res } = await api.post('/todos', { text: value });
      setTodos((list) => [res.todo, ...list]);
      setText('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAdding(false);
    }
  }

  async function updateTodo(todo, changes) {
    const previous = data;
    setTodos((list) => list.map((t) => (t._id === todo._id ? { ...t, ...changes } : t))); // optimistic
    try {
      await api.put(`/todos/${todo._id}`, changes);
      return true;
    } catch (err) {
      mutate(previous, { revalidate: false });
      toast.error(getErrorMessage(err));
      return false;
    }
  }

  async function deleteTodo(todo) {
    const previous = data;
    setTodos((list) => list.filter((t) => t._id !== todo._id));
    try {
      await api.delete(`/todos/${todo._id}`);
    } catch (err) {
      mutate(previous, { revalidate: false });
      toast.error(getErrorMessage(err));
    }
  }

  const openCount = todos.filter((t) => !t.done).length;

  return (
    <section aria-labelledby="todos-heading" className="card flex flex-col">
      <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
        <h2 id="todos-heading" className="font-display text-base font-bold">
          To-dos
        </h2>
        <span className="text-xs text-muted">{todos.length ? `${openCount} open · ${todos.length - openCount} done` : ''}</span>
      </div>

      <form onSubmit={addTodo} className="flex gap-2 px-4 pt-4">
        <label htmlFor="new-todo" className="sr-only">
          New to-do
        </label>
        <input
          id="new-todo"
          className="input"
          placeholder="Add a task…"
          maxLength={300}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" className="btn-primary shrink-0" disabled={adding || !text.trim()}>
          {adding ? <Spinner label="Adding" /> : <Plus className="size-4" aria-hidden="true" />}
          <span className="hidden sm:inline">Add</span>
          <span className="sr-only sm:hidden">Add task</span>
        </button>
      </form>

      <div className="p-2 pb-3">
        {isLoading ? (
          <div className="flex justify-center p-6 text-primary">
            <Spinner label="Loading to-dos" />
          </div>
        ) : todos.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm leading-relaxed text-muted text-pretty">
            Nothing to do yet. Add a task, or use <span className="font-medium text-accent">Extract tasks</span> on a note.
          </p>
        ) : (
          <ul className="flex flex-col">
            {todos.map((todo) => (
              <TodoItem
                key={todo._id}
                todo={todo}
                sourceNote={todo.sourceNoteId ? notesById.get(todo.sourceNoteId) : null}
                onOpenNote={onOpenNote}
                onUpdate={updateTodo}
                onDelete={deleteTodo}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function TodoItem({ todo, sourceNote, onOpenNote, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(todo.text);

  async function commit() {
    const next = value.trim();
    if (!next || next === todo.text) {
      setValue(todo.text);
      setEditing(false);
      return;
    }
    if (await onUpdate(todo, { text: next })) setEditing(false);
  }

  return (
    <li className="group flex items-start gap-3 rounded-xl px-2 py-2 hover:bg-canvas">
      <input
        type="checkbox"
        checked={todo.done}
        onChange={() => onUpdate(todo, { done: !todo.done })}
        aria-label={`Mark "${todo.text}" as ${todo.done ? 'not done' : 'done'}`}
        className="mt-0.5 size-4 shrink-0 cursor-pointer accent-primary"
      />

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        {editing ? (
          <input
            autoFocus
            aria-label="Edit task"
            className="input py-1"
            maxLength={300}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !isComposing(e)) commit();
              if (e.key === 'Escape') {
                setValue(todo.text);
                setEditing(false);
              }
            }}
          />
        ) : (
          <span className={cx('text-sm leading-relaxed break-words', todo.done && 'text-muted line-through')}>
            {todo.text}
          </span>
        )}
        {sourceNote && (
          <button
            type="button"
            onClick={() => onOpenNote(sourceNote)}
            className="self-start truncate text-xs text-muted underline-offset-2 hover:text-primary hover:underline"
          >
            from {sourceNote.title}
          </button>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
        {editing ? (
          <>
            <button type="button" className="btn-ghost p-1.5" onClick={commit} aria-label="Save task">
              <Check className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn-ghost p-1.5"
              onClick={() => {
                setValue(todo.text);
                setEditing(false);
              }}
              aria-label="Cancel editing"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </>
        ) : (
          <button type="button" className="btn-ghost p-1.5" onClick={() => setEditing(true)} aria-label={`Edit "${todo.text}"`}>
            <Pencil className="size-4" aria-hidden="true" />
          </button>
        )}
        <button type="button" className="btn-danger p-1.5" onClick={() => onDelete(todo)} aria-label={`Delete "${todo.text}"`}>
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

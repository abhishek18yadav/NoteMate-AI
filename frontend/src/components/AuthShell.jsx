import { NotebookPen } from 'lucide-react';

/** Shared layout and field component for the sign in / sign up pages. */
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <main className="flex min-h-full items-center justify-center px-4 py-12">
      <div className="flex w-full max-w-sm flex-col gap-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-primary text-on-primary">
            <NotebookPen className="size-6" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-2xl font-bold text-balance">{title}</h1>
            <p className="text-sm leading-relaxed text-muted text-pretty">{subtitle}</p>
          </div>
        </div>
        <div className="card p-6 shadow-sm">{children}</div>
        <p className="text-center text-sm text-muted">{footer}</p>
      </div>
    </main>
  );
}

export function Field({ id, label, error, ...inputProps }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        className="input"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...inputProps}
      />
      {error && (
        <p id={`${id}-error`} className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

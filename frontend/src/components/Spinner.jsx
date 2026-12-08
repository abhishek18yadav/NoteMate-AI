import { cx } from '../utils/format.js';

/** Accessible loading indicator. */
export default function Spinner({ className, label = 'Loading' }) {
  return (
    <span role="status" className={cx('inline-flex items-center', className)}>
      <span
        aria-hidden="true"
        className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function FullPageSpinner() {
  return (
    <div className="flex h-full items-center justify-center text-primary">
      <Spinner className="scale-150" label="Loading NoteMate" />
    </div>
  );
}

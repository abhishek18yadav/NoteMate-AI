/** Joins truthy class names. */
export const cx = (...classes) => classes.filter(Boolean).join(' ');

/** "Just now", "5 min ago", "Yesterday", or a short date. */
export function timeAgo(value) {
  const date = new Date(value);
  const seconds = Math.round((Date.now() - date.getTime()) / 1000);
  if (seconds < 45) return 'Just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  if (hours < 48) return 'Yesterday';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** "work, Ideas , #home" -> ["work", "ideas", "home"] */
export const parseTags = (text) => [
  ...new Set(
    text
      .split(',')
      .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
      .filter(Boolean),
  ),
];

/** True while a CJK IME is composing, so Enter shouldn't submit. */
export const isComposing = (event) => event.nativeEvent.isComposing || event.keyCode === 229;

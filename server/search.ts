/** Treat search text as literal input, not a user-supplied regular expression. */
export function literalSearch(value: unknown): RegExp | null {
  if (typeof value !== 'string') return null;
  const term = value.trim().slice(0, 100);
  return term ? new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') : null;
}

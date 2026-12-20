// The columns a table folds away, as they are remembered and as they are applied. Pure.

/** The hidden columns as they are kept in storage. */
export function formatHidden(hidden: ReadonlySet<string>): string {
  return JSON.stringify([...hidden]);
}

/** The hidden columns a stored text names; none for a text that is not a list of names. */
export function parseHidden(text: string | null): ReadonlySet<string> {
  if (text === null) return new Set();
  try {
    const parsed: unknown = JSON.parse(text);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((name): name is string => typeof name === "string"));
  } catch {
    return new Set();
  }
}

/**
 * The remembered columns that hide something of this table. A name the table no longer has is
 * dropped, and a choice that would hide every column is not applied: what was remembered was
 * chosen for another shape of the table, and a table of nothing has no way back.
 */
export function hiddenOf(
  columns: readonly string[],
  remembered: Iterable<string>,
): ReadonlySet<string> {
  const names = new Set(remembered);
  const hidden = new Set(columns.filter((column) => names.has(column)));
  return hidden.size === columns.length ? new Set() : hidden;
}

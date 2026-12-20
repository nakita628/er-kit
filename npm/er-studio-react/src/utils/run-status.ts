// The words the page says about a run: how many rows and statements and how long, which
// statements the SQL tab shows, and how a placeholder is written. Pure.
import type { Dialect, RunResult, SqlPreview } from "@/types.js";

/** `1 row`, `3 rows`. */
export function plural(count: number, one: string, many: string): string {
  return `${count.toLocaleString()} ${count === 1 ? one : many}`;
}

/** `3 statements`. */
export function statementCount(count: number): string {
  return plural(count, "statement", "statements");
}

/** How many rows came back; when the server sent only the first of them, that is said. */
export function rowSummary(result: Pick<RunResult, "result" | "rowCount">): string {
  if (result.rowCount === null) return "one value";
  const shown = Array.isArray(result.result) ? result.result.length : 1;
  const rows = plural(result.rowCount, "row", "rows");
  return shown < result.rowCount ? `first ${shown.toLocaleString()} of ${rows}` : rows;
}

export function runStatus(running: boolean, result: RunResult | null): string {
  if (running) return "Running…";
  if (result === null) return "";
  return `${rowSummary(result)} · ${result.durationMs} ms · ${statementCount(result.statements.length)}`;
}

export function sqlStatus(
  preview: Pick<SqlPreview, "updating" | "stale">,
  shown: SqlPreview["data"],
): string {
  if (preview.updating) return "Updating…";
  if (shown === null || preview.stale) return "";
  return `${statementCount(shown.statements.length)} · ${shown.durationMs} ms`;
}

/** The statements the SQL tab shows: the text's own, or an earlier text's under the note; none when reading failed. */
export function shownStatements(preview: SqlPreview): SqlPreview["data"] {
  return (preview.note === null || preview.stale) && preview.error === null ? preview.data : null;
}

/** How the dialect writes a placeholder: `$1` in PostgreSQL, `?1` elsewhere. */
export function placeholderOf(dialect: Dialect | null, position: number): string {
  return dialect === "postgresql" ? `$${position + 1}` : `?${position + 1}`;
}

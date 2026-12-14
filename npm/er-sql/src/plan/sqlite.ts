import type { PlanNode } from "./model.js";
import { recordOf, text } from "./model.js";

type SqliteRow = { readonly id: number; readonly parent: number; readonly detail: string };

/** A field SQLite's driver may hand back as a number or as its text. */
function integer(value: unknown): number | null {
  const parsed = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  return typeof parsed === "number" && Number.isInteger(parsed) ? parsed : null;
}

function rowOf(value: unknown): SqliteRow | null {
  const record = recordOf(value);
  if (record === null) return null;
  const id = integer(record["id"]);
  const parent = integer(record["parent"]);
  const detail = text(record, "detail");
  return id === null || parent === null || detail === undefined ? null : { id, parent, detail };
}

/**
 * SQLite's `EXPLAIN QUERY PLAN` rows (`id`, `parent`, 0 for a root, and `detail`) as the plan's
 * steps; a row not of that shape is left out. The raw plan is indented by depth, as SQLite's shell
 * prints it.
 */
export function sqlitePlan(rows: readonly unknown[]): {
  readonly nodes: PlanNode[];
  readonly raw: string;
} {
  const read = rows.map((row) => rowOf(row)).filter((row) => row !== null);
  const byId = new Map(read.map((row) => [row.id, row]));
  const depth = (row: SqliteRow): number => {
    let count = 0;
    let current = row.parent === 0 ? undefined : byId.get(row.parent);
    // A parent loop in bad rows stops at the number of rows.
    while (current !== undefined && count < read.length) {
      count += 1;
      current = current.parent === 0 ? undefined : byId.get(current.parent);
    }
    return count;
  };
  return {
    nodes: read.map((row) => ({
      id: String(row.id),
      parent: row.parent !== 0 && byId.has(row.parent) ? String(row.parent) : null,
      label: row.detail,
      detail: null,
      cost: null,
      rows: null,
    })),
    raw: read.map((row) => `${"  ".repeat(depth(row))}${row.detail}`).join("\n"),
  };
}

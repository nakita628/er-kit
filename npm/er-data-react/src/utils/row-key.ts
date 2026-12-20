// What names a row: the cells of its key, as the database, React and a confirmation each
// need them. Pure.
import type { DataRow } from "@/types.js";

import { displayCell } from "./cell-text.js";

/** The cells of `key`, absent ones as null: what names this row to the database. */
export function keyOf(row: DataRow, key: readonly string[]): DataRow {
  return Object.fromEntries(key.map((name) => [name, row[name] ?? null]));
}

/**
 * What a table calls this row: the primary key where the model has one, and otherwise every column
 * of it. Selection, the React key and the delete dialog all have to name the same row, and a page
 * of a keyless model still has to draw without two rows colliding.
 */
export function rowId(row: DataRow, key: readonly string[]): string {
  return JSON.stringify(keyOf(row, key));
}

/** `id = 3, email = a@b.c` — the row as a confirmation names it. */
export function keyLabel(row: DataRow, key: readonly string[]): string {
  return key.map((name) => `${name} = ${displayCell(row[name] ?? null)}`).join(", ");
}

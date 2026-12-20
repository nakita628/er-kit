// The rows a search keeps. Pure.
import type { DataRow } from "@/types.js";

import { displayCell } from "./cell-text.js";

/** The rows any of whose `columns` reads `query`, ignoring case; every row for an empty query. */
export function filterRows(
  rows: readonly DataRow[],
  columns: readonly string[],
  query: string,
): readonly DataRow[] {
  const needle = query.trim().toLowerCase();
  if (needle === "") return rows;
  return rows.filter((row) =>
    columns.some((column) =>
      displayCell(row[column] ?? null)
        .toLowerCase()
        .includes(needle),
    ),
  );
}

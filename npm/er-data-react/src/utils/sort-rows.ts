// The order of a result's rows: two cells compared, and the rows sorted by a column. Pure.
import type { CellValue, DataRow } from "@/types.js";

/** The order a column is sorted in. */
export type SortDirection = "ascending" | "descending";

/** A column to sort by, and which way. */
export type RowSort = { readonly column: string; readonly direction: SortDirection };

/** Two cells in order: numbers by value, text naturally (`a2` before `a10`), NULL last. */
export function compareCells(a: CellValue, b: CellValue): number {
  if (a === b) return 0;
  // NULLs go last whichever way the column is sorted, as they do in a spreadsheet.
  if (a === null) return 1;
  if (b === null) return -1;
  return typeof a === "number" && typeof b === "number"
    ? a - b
    : String(a).localeCompare(String(b), undefined, { numeric: true });
}

/** The rows in `sort`'s order, NULLs last either way; as they came when there is no sort. */
export function sortRows(rows: readonly DataRow[], sort: RowSort | null): readonly DataRow[] {
  if (sort === null) return rows;
  const { column, direction } = sort;
  const sign = direction === "ascending" ? 1 : -1;
  return rows.toSorted((a, b) => {
    const left = a[column] ?? null;
    const right = b[column] ?? null;
    // NULL stays last when the order is turned round.
    if (left === null || right === null) return compareCells(left, right);
    return sign * compareCells(left, right);
  });
}

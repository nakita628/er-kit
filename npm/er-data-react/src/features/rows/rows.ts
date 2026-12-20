// Rows of a table, as the data views show them: a cell's text, a row's identity, the rows as
// CSV / TSV / JSON, and the filtering and ordering a result is narrowed with. Pure. Taken from
// the Studios of hekireki, djangoer and drizzler, which wrote the same functions three times.

/** A cell as the database sends it over JSON. */
export type CellValue = string | number | boolean | null;

/** A row: its cells, by column name. */
export type DataRow = Readonly<Record<string, CellValue>>;

/** The order a column is sorted in. */
export type SortDirection = "ascending" | "descending";

/** A column to sort by, and which way. */
export type RowSort = { readonly column: string; readonly direction: SortDirection };

/** A cell as it reads: `NULL` for null, `true` / `false`, and every other value as its text. */
export function displayCell(value: CellValue): string {
  if (value === null) return "NULL";
  if (typeof value === "boolean") return value ? "true" : "false";
  return String(value);
}

/** A cell as an editor starts from: empty for null, so typing replaces it rather than appends. */
export function editableText(value: CellValue): string {
  if (value === null) return "";
  return displayCell(value);
}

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

function escapeCsv(value: CellValue) {
  const text = value === null ? "" : String(value);
  return /[",\n\r]/u.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** The rows as CSV, the named columns only: null as an empty field. */
export function toCsv(columns: readonly string[], rows: readonly DataRow[]): string {
  return [
    columns.map((column) => escapeCsv(column)).join(","),
    ...rows.map((row) => columns.map((column) => escapeCsv(row[column] ?? null)).join(",")),
  ].join("\n");
}

/**
 * The rows as a spreadsheet pastes them. Tabs and newlines inside a value would end the cell or
 * the row, so they are written as spaces rather than quoted: TSV has no quoting to speak of, and a
 * broken paste is worse than a flattened one.
 */
function flattenTsv(value: CellValue) {
  return value === null ? "" : String(value).replaceAll(/[\t\n\r]/gu, " ");
}

/** The rows as tab-separated text, the named columns only. */
export function toTsv(columns: readonly string[], rows: readonly DataRow[]): string {
  return [
    columns.map((column) => flattenTsv(column)).join("\t"),
    ...rows.map((row) => columns.map((column) => flattenTsv(row[column] ?? null)).join("\t")),
  ].join("\n");
}

/** The rows as JSON objects, the named columns only, absent cells as null. */
export function toJson(columns: readonly string[], rows: readonly DataRow[]): string {
  return JSON.stringify(
    rows.map((row) => Object.fromEntries(columns.map((column) => [column, row[column] ?? null]))),
    null,
    2,
  );
}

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

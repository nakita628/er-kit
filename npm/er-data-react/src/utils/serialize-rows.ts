// The rows as a file's text: CSV, TSV or JSON, the named columns only. Pure.
import type { CellValue, DataRow } from "@/types.js";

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

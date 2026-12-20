// What a run came back with, as a table. Pure.
import type { CellValue, DataRow } from "er-data-react";

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cellOf(value: unknown): CellValue {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return value;
  }
  return JSON.stringify(value);
}

/**
 * The result as a table, when it is one: an array of objects is a row per object, one object is
 * one row, and a nested value (an included relation, an aggregate) is its JSON in the cell.
 * Anything else — a count, a list of numbers, null — has no columns, and is null.
 */
export function tableOf(
  value: unknown,
): { readonly columns: string[]; readonly rows: DataRow[] } | null {
  const items: readonly unknown[] = Array.isArray(value) ? value : [value];
  if (items.length === 0 || !items.every((item) => isRecord(item))) return null;
  const records = items.filter((item) => isRecord(item));
  const columns = [...new Set(records.flatMap((item) => Object.keys(item)))];
  return {
    columns,
    rows: records.map((item) =>
      Object.fromEntries(columns.map((column) => [column, cellOf(item[column])])),
    ),
  };
}

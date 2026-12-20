// A cell as text: what it reads as in a table, and what an editor starts from. Pure.
import type { CellValue } from "@/types.js";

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

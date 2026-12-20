// From what was typed to the value a column takes, and what is wrong with it. Pure: the server has
// the last word on every value, these only catch what can be caught before it is asked.
import type { DataField, Draft, FieldInput } from "../../types.js";
import { editableText } from "../rows/rows.js";
import type { CellValue, DataRow } from "../rows/rows.js";

const INTEGER = /^-?\d+$/u;

/** Whether the text stands for NULL in this column: empty, or the word itself, where NULL is allowed. */
function isNull(field: DataField, text: string) {
  return !field.isRequired && (text === "" || text === "NULL");
}

const PARSERS: Readonly<Record<FieldInput, (text: string) => CellValue>> = {
  integer: (text) => (INTEGER.test(text.trim()) ? Number(text) : text),
  number: (text) => {
    const value = Number(text);
    return text.trim() !== "" && Number.isFinite(value) ? value : text;
  },
  boolean: (text) => {
    if (text === "true" || text === "1") return true;
    if (text === "false" || text === "0") return false;
    return text;
  },
  enum: (text) => text,
  text: (text) => text,
};

/**
 * The value a column takes from what was typed. A number that does not read as one is sent as
 * the text it is, for the server to refuse in its own words.
 */
export function parseInput(field: DataField, text: string): CellValue {
  return isNull(field, text) ? null : PARSERS[field.input](text);
}

const CHECKS: Readonly<Record<FieldInput, (text: string, field: DataField) => string | null>> = {
  integer: (text) => (INTEGER.test(text.trim()) ? null : "A whole number"),
  number: (text) => (text.trim() !== "" && Number.isFinite(Number(text)) ? null : "A number"),
  boolean: (text) => (["true", "false", "1", "0"].includes(text) ? null : "true or false"),
  enum: (text, field) =>
    (field.options ?? []).includes(text) ? null : `One of ${(field.options ?? []).join(", ")}`,
  text: () => null,
};

/** What is wrong with what was typed, in a few words; null when nothing the views can see is. */
export function inputError(field: DataField, text: string): string | null {
  if (text === "") return field.isRequired && field.isGenerated !== true ? "Required" : null;
  if (isNull(field, text)) return null;
  return CHECKS[field.input](text, field);
}

/** The errors of a whole draft, by column; empty when it can be sent. */
export function draftErrors(
  fields: readonly DataField[],
  draft: Draft,
): Readonly<Record<string, string>> {
  return Object.fromEntries(
    fields.flatMap((field) => {
      const error = inputError(field, draft[field.name] ?? "");
      return error === null ? [] : [[field.name, error]];
    }),
  );
}

/** The texts an editor starts from: a row's cells, or empty for a new row. */
export function draftOf(fields: readonly DataField[], row: DataRow | null): Draft {
  return Object.fromEntries(
    fields.map((field) => [field.name, row === null ? "" : editableText(row[field.name] ?? null)]),
  );
}

/**
 * The values of a new row: every column typed in, and the generated ones left out when left empty,
 * so the database fills them in rather than being sent a NULL it would refuse.
 */
export function insertValues(fields: readonly DataField[], draft: Draft): DataRow {
  return Object.fromEntries(
    fields
      .filter((field) => !(field.isGenerated === true && (draft[field.name] ?? "") === ""))
      .map((field) => [field.name, parseInput(field, draft[field.name] ?? "")]),
  );
}

/** The values an edit changes: only the columns whose text is no longer what the row had. */
export function updateValues(fields: readonly DataField[], row: DataRow, draft: Draft): DataRow {
  return Object.fromEntries(
    fields
      .filter((field) => (draft[field.name] ?? "") !== editableText(row[field.name] ?? null))
      .map((field) => [field.name, parseInput(field, draft[field.name] ?? "")]),
  );
}

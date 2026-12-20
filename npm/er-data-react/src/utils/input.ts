// From what was typed to the value a column takes, and what is wrong with it. Pure: the server has
// the last word on every value, these only catch what can be caught before it is asked.
import type { CellValue, DataField, FieldInput } from "@/types.js";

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

// A row as an editor holds it: the texts it starts from, what is wrong with them, and the
// values they come to when they are sent. Pure.
import type { DataField, DataRow, Draft } from "@/types.js";

import { editableText } from "./cell-text.js";
import { inputError, parseInput } from "./input.js";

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

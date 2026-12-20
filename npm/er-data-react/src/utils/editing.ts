// What an edit comes to: decided here, from the edit and the row, before anything is sent. Pure;
// the hooks carry the decision out. Nothing that can already be seen to be wrong is sent, and
// nothing that did not change.
import type { DataField, DataRow, Draft } from "@/types.js";

import { editableText } from "./cell-text.js";
import { draftErrors, insertValues, updateValues } from "./draft.js";
import { parseInput } from "./input.js";
import { keyOf } from "./row-key.js";

/** What to do when an edit is saved. */
export type EditPlan =
  /** Nothing to send: close the editor. */
  | { readonly kind: "close" }
  /** The edit cannot be sent as it is: keep the editor open, with what is wrong shown. */
  | { readonly kind: "invalid" }
  | { readonly kind: "insert"; readonly values: DataRow }
  | { readonly kind: "update"; readonly key: DataRow; readonly values: DataRow };

/** A cell typed into, saved: update that one column if it changed and reads as it should. */
export function planCell(
  field: DataField,
  row: DataRow,
  rowKey: readonly string[],
  text: string,
  error: string | null,
): EditPlan {
  if (error !== null) return { kind: "invalid" };
  if (text === editableText(row[field.name] ?? null)) return { kind: "close" };
  return {
    kind: "update",
    key: keyOf(row, rowKey),
    values: { [field.name]: parseInput(field, text) },
  };
}

/**
 * A form saved: a new row is inserted with what was typed (the generated columns left to the
 * database when left empty); an edited row is updated in the columns that changed.
 */
export function planForm(
  fields: readonly DataField[],
  rowKey: readonly string[],
  row: DataRow | null,
  draft: Draft,
): EditPlan {
  if (Object.keys(draftErrors(fields, draft)).length > 0) return { kind: "invalid" };
  if (row === null) return { kind: "insert", values: insertValues(fields, draft) };
  const values = updateValues(fields, row, draft);
  if (Object.keys(values).length === 0) return { kind: "close" };
  return { kind: "update", key: keyOf(row, rowKey), values };
}

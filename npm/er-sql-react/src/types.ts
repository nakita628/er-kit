// The shapes the SQL views are handed: a value as a driver takes it, and a table as the
// editor knows it.

/** A value bound to a placeholder, as a driver takes it over JSON. */
export type CellValue = string | number | boolean | null;

/**
 * A table as the editor completes and explains it: the name the database knows, a word on what it
 * is (the model it maps, say), and its columns, each with a word on its type.
 */
export type EditorTable = {
  readonly name: string;
  readonly detail: string;
  readonly columns: readonly { readonly name: string; readonly detail: string }[];
};

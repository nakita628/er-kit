// What a field reads as in a list or on a card: its type, and the faint line under it. One-line
// string functions, written here rather than asked of er-chart, so a page that lists fields and
// draws no diagram does not load the engine (in a browser, a WebAssembly module) for a label.
// `labels.test.ts` holds them to what er-chart says.

/** What a field's type label is read from. */
export type TypedField = {
  readonly type?: string;
  readonly isList?: boolean;
  readonly isRequired?: boolean;
};

/** What a field's detail line is read from. */
export type DetailedField = {
  readonly documentation?: string | null;
  readonly attributes?: readonly string[];
};

/**
 * The attributes a detail line shows when the schema names none of its own: the ones a card does
 * not draw another way. er-chart's `DEFAULT_NOTE_PREFIXES`.
 */
export const NOTE_PREFIXES: readonly string[] = [
  ".default(",
  ".defaultNow(",
  ".defaultRandom(",
  ".$defaultFn(",
  ".$onUpdate(",
  ".generatedAlwaysAs(",
  "@default(",
  "@updatedAt",
  "@db.",
];

/** A field's type as a card shows it: `[]` for a list, `?` when nullable. */
export function fieldTypeLabel(field: TypedField): string {
  const type = field.type ?? "";
  if (field.isList === true) return `${type}[]`;
  // Nullable unless said to be required, as er-chart reads a field that does not say.
  return field.isRequired === true ? type : `${type}?`;
}

/**
 * The faint second line of a field row: the attributes the drawing does not show another way,
 * then the first line of its doc comment. Empty when the field has neither.
 */
export function fieldDetail(
  field: DetailedField,
  notePrefixes: readonly string[] = NOTE_PREFIXES,
): string {
  const notes = (field.attributes ?? [])
    .filter((attribute) => notePrefixes.some((prefix) => attribute.startsWith(prefix)))
    .join(" ");
  const documentation = (field.documentation ?? "").split("\n")[0]?.trim() ?? "";
  return [notes, documentation].filter((part) => part !== "").join(" · ");
}

// The inferred types as TypeScript reads them. Pure.

/** A column or parameter's type with `| null` where it may be NULL (never on `null` or `unknown`). */
export function tsUnion(column: {
  readonly tsType: string;
  readonly nullable: boolean | null;
}): string {
  return column.nullable === true && column.tsType !== "null" && column.tsType !== "unknown"
    ? `${column.tsType} | null`
    : column.tsType;
}

/** `{ a: number; b: string }` → one property per line, the way an editor shows it on hover. */
export function formatType(type: string): string {
  if (!type.startsWith("{ ") || !type.endsWith(" }")) return type;
  const inner = type.slice(2, -2);
  if (inner === "") return "{}";
  return `{\n${inner
    .split("; ")
    .map((entry) => `  ${entry}`)
    .join("\n")}\n}`;
}

/** What `Row` means for the statement: rows read, rows a write returns, or none. */
export function rowNoteOf(statement: {
  readonly kind: string;
  readonly columns: readonly unknown[];
}): string {
  if (statement.kind === "select") {
    return "Row is what a driver hands back for each row; a column that may be NULL carries | null. Params is the tuple (or the object, for named placeholders) the statement binds.";
  }
  return statement.columns.length === 0
    ? "A write without RETURNING yields no rows, so Row is never; the driver reports the affected count instead."
    : "Row is what RETURNING hands back for each written row.";
}

/** The types as one block of TypeScript, to copy into a project. */
export function typesSnippet(statement: {
  readonly rowType: string;
  readonly paramsType: string;
}): string {
  return `type Row = ${formatType(statement.rowType)}\n\ntype Params = ${formatType(statement.paramsType)}`;
}

// A query page's run, whatever the ORM: what came back, the statements the ORM sent for it, and
// the words the page says about them. The language, the completion and the running are each
// studio's; these shapes are what its server hands the page. Pure.
import type { CellValue, DataRow } from "er-data-react";

export type Dialect = "postgresql" | "mysql" | "sqlite";

/** One statement the ORM sent to the database. */
export type SentStatement = {
  /** As the driver received it. */
  readonly sql: string;
  /** Laid out a clause per line, when the server formats it. */
  readonly formatted?: string;
  readonly params: readonly unknown[];
  readonly durationMs: number;
  /** The rows it returned or changed, when the driver says. */
  readonly rowCount?: number | null;
};

/** What a run came back with. */
export type RunResult = {
  /** The value the call returned: rows, one row, a count, null. */
  readonly result: unknown;
  /** How many rows there were in all (the server may send only the first); null for one value. */
  readonly rowCount: number | null;
  readonly durationMs: number;
  readonly statements: readonly SentStatement[];
};

/** The SQL the text in the editor sends, as it is typed. */
export type SqlPreview = {
  readonly data: {
    readonly statements: readonly SentStatement[];
    readonly durationMs: number;
  } | null;
  /** Why reading it failed, as the host words it. */
  readonly error: string | null;
  /** Why the text shows no SQL as it stands (a write, a problem), when it does not. */
  readonly note: string | null;
  /** Whether `data` is an earlier text's, kept in view under the note. */
  readonly stale: boolean;
  readonly updating: boolean;
};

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

/** `1 row`, `3 rows`. */
export function plural(count: number, one: string, many: string): string {
  return `${count.toLocaleString()} ${count === 1 ? one : many}`;
}

/** `3 statements`. */
export function statementCount(count: number): string {
  return plural(count, "statement", "statements");
}

/** How many rows came back; when the server sent only the first of them, that is said. */
export function rowSummary(result: Pick<RunResult, "result" | "rowCount">): string {
  if (result.rowCount === null) return "one value";
  const shown = Array.isArray(result.result) ? result.result.length : 1;
  const rows = plural(result.rowCount, "row", "rows");
  return shown < result.rowCount ? `first ${shown.toLocaleString()} of ${rows}` : rows;
}

export function runStatus(running: boolean, result: RunResult | null): string {
  if (running) return "Running…";
  if (result === null) return "";
  return `${rowSummary(result)} · ${result.durationMs} ms · ${statementCount(result.statements.length)}`;
}

export function sqlStatus(
  preview: Pick<SqlPreview, "updating" | "stale">,
  shown: SqlPreview["data"],
): string {
  if (preview.updating) return "Updating…";
  if (shown === null || preview.stale) return "";
  return `${statementCount(shown.statements.length)} · ${shown.durationMs} ms`;
}

/** The statements the SQL tab shows: the text's own, or an earlier text's under the note; none when reading failed. */
export function shownStatements(preview: SqlPreview): SqlPreview["data"] {
  return (preview.note === null || preview.stale) && preview.error === null ? preview.data : null;
}

/** How the dialect writes a placeholder: `$1` in PostgreSQL, `?1` elsewhere. */
export function placeholderOf(dialect: Dialect | null, position: number): string {
  return dialect === "postgresql" ? `$${position + 1}` : `?${position + 1}`;
}

/**
 * What the ER diagram lights up for the models a call touches: the diagram knows tables and
 * columns by their database names, the call names models and fields. Lowercased, as the canvas's
 * highlight takes them; null to leave every model lit.
 */
export function touchedHighlight(
  touched: readonly { readonly model: string; readonly fields: readonly string[] }[],
  models: readonly {
    readonly name: string;
    readonly dbName: string | null;
    readonly fields: readonly { readonly name: string; readonly dbName?: string | null }[];
  }[],
): ReadonlyMap<string, ReadonlySet<string>> | null {
  const byName = new Map(models.map((model) => [model.name, model]));
  const tables = touched.flatMap(({ model, fields }): [string, ReadonlySet<string>][] => {
    const declared = byName.get(model);
    if (declared === undefined) return [];
    const columns = new Map(
      declared.fields.map((field) => [field.name, field.dbName ?? field.name]),
    );
    return [
      [
        (declared.dbName ?? declared.name).toLowerCase(),
        new Set(fields.map((name) => (columns.get(name) ?? name).toLowerCase())),
      ],
    ];
  });
  return tables.length === 0 ? null : new Map(tables);
}

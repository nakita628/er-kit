// The execution plans the databases print, read into one shape. What a driver hands back is
// checked here, field by field, so the views read plain data. Pure: JSON text is parsed here, and
// text that is not JSON gives a plan with no steps.
import type { Dialect } from "../types.js";
import type { QueryPlan } from "./model.js";
import { mysqlPlan } from "./mysql.js";
import { postgresPlan } from "./postgres.js";
import { sqlitePlan } from "./sqlite.js";

/** The EXPLAIN each database answers with a plan a program can read; a trailing `;` is dropped. */
export function explainStatement(dialect: Dialect, sql: string): string {
  const body = sql.trim().replace(/;\s*$/u, "");
  if (dialect === "postgresql") return `EXPLAIN (FORMAT JSON) ${body}`;
  if (dialect === "mysql") return `EXPLAIN FORMAT=JSON ${body}`;
  return `EXPLAIN QUERY PLAN ${body}`;
}

/** The column the plan's JSON document comes back in, by dialect; SQLite's plan is its rows. */
const DOCUMENT_COLUMNS = { postgresql: "QUERY PLAN", mysql: "EXPLAIN", sqlite: null } as const;

function parsed(document: unknown): unknown {
  if (typeof document !== "string") return document;
  try {
    return JSON.parse(document);
  } catch {
    return null;
  }
}

/**
 * The plan in the rows `explainStatement`'s statement returned: SQLite's from the rows themselves,
 * PostgreSQL's and MySQL's from the JSON document in the first row, as a value or as JSON text.
 */
export function planOf(
  dialect: Dialect,
  rows: readonly Readonly<Record<string, unknown>>[],
): QueryPlan {
  const column = DOCUMENT_COLUMNS[dialect];
  if (column === null) return { dialect, ...sqlitePlan(rows) };
  const original = rows[0]?.[column] ?? null;
  const document = parsed(original);
  return {
    dialect,
    nodes: dialect === "postgresql" ? postgresPlan(document) : mysqlPlan(document),
    raw:
      typeof original === "string" && document === null
        ? original
        : JSON.stringify(document, null, 2),
  };
}

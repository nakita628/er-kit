/**
 * The analysis: a parsed statement against the schema becomes a data-flow graph (what feeds
 * what, from the tables up to the result), the lineage of every output column, the row type a
 * driver would hand back, the type of every placeholder, and the problems found on the way.
 *
 * Every relation a query reads — a table, a CTE, a subquery — is a node; every clause that
 * changes the rows — a join, a filter, a grouping, the projection, a sort, a limit — is a node
 * after it; and a subquery inside an expression feeds the clause it sits in with a `lookup`
 * edge. Column references are resolved through the scopes of the query, outer scopes included,
 * so a correlated subquery reads the row of the query around it.
 */
import type { Statement } from "../ast.js";
import { parseStatements } from "../parse.js";
import { buildQuery } from "./body.js";
import { warn } from "./context.js";
import type { Context } from "./context.js";
import { buildInsert } from "./insert.js";
import type { Analysis, AnalysisSchema, SchemaTable, StatementAnalysis } from "./model.js";
import { finish } from "./output.js";
import { buildDelete, buildUpdate } from "./update.js";

function makeContext(
  text: string,
  schema: AnalysisSchema,
  tables: ReadonlyMap<string, SchemaTable>,
): Context {
  return {
    dialect: schema.dialect,
    text,
    tables,
    nodes: [],
    edges: [],
    refs: [],
    diagnostics: [],
    params: [],
    counter: 0,
    buildQuery,
  };
}

function analyzeStatement(
  text: string,
  statement: Statement,
  schema: AnalysisSchema,
  tables: ReadonlyMap<string, SchemaTable>,
): StatementAnalysis {
  const ctx = makeContext(text, schema, tables);
  switch (statement.type) {
    case "select": {
      const built = buildQuery(
        ctx,
        statement.query,
        { relations: [], outer: null, ctes: new Map() },
        "main",
      );
      return finish(ctx, "select", statement.range, built.columns);
    }
    case "insert":
      return finish(ctx, "insert", statement.range, buildInsert(ctx, statement));
    case "update":
      return finish(ctx, "update", statement.range, buildUpdate(ctx, statement));
    case "delete":
      return finish(ctx, "delete", statement.range, buildDelete(ctx, statement));
    case "other":
      warn(
        ctx,
        `${statement.keyword} statements are run as written; only SELECT, INSERT, UPDATE and DELETE are drawn`,
        statement.range,
        "info",
      );
      return finish(ctx, "other", statement.range, []);
    case "invalid":
      warn(
        ctx,
        statement.message,
        { start: statement.offset, end: Math.min(statement.offset + 1, text.length) },
        "error",
      );
      return finish(ctx, "invalid", statement.range, []);
    default:
      return finish(ctx, "other", { start: 0, end: text.length }, []);
  }
}

/** Every statement of the text, analyzed against the schema. */
export function analyze(text: string, schema: AnalysisSchema): Analysis {
  const statements = parseStatements(text);
  // The tables by lowercased name, read once for every statement of the text.
  const tables = new Map(schema.tables.map((table) => [table.name.toLowerCase(), table]));
  return {
    statements: statements.map((statement) => analyzeStatement(text, statement, schema, tables)),
  };
}

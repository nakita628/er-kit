// INSERT, and what the DML statements share: the target table and RETURNING.
import type { Range, SelectItem, Statement, TableName } from "../ast.js";
import { buildCtes, buildQuery } from "./body.js";
import { addEdge, addNode, nextId, snippet, typeOfColumn, warn } from "./context.js";
import type { Context, Resolved, Scope, Typing } from "./context.js";
import { lookupTable, tableRelation } from "./from.js";
import type { FromResult } from "./from.js";
import type { SchemaColumn, SchemaTable } from "./model.js";
import { collectParams } from "./params.js";
import { expandStar, outputName, selectRange } from "./select.js";
import { typeOf } from "./typing.js";

export function targetRelation(
  ctx: Context,
  table: TableName,
  alias: string | null,
  range: Range,
  scope: Scope,
  scopeName: string,
): FromResult {
  return tableRelation(ctx, { type: "table", table, alias, range }, scope, scopeName);
}

export function buildReturning(
  ctx: Context,
  items: readonly SelectItem[] | null,
  previous: string,
  scope: Scope,
  scopeName: string,
): readonly Resolved[] {
  if (items === null) return [];
  const nodeId = nextId(ctx);
  const typing: Typing = { ctx, scope, aliases: null, lookups: new Map() };
  const columns = items.flatMap((item): Resolved[] => {
    if (item.expr.type === "star") return [...expandStar(ctx, scope, item.expr).columns];
    const type = typeOf(typing, item.expr);
    return [
      { ...type, name: outputName(ctx, item), expression: snippet(ctx, item.expr.range, 200) },
    ];
  });
  ctx.nodes.push({
    id: nodeId,
    kind: "returning",
    label: "RETURNING",
    details: columns.map((column) => column.name),
    range: selectRange(items),
    scope: scopeName,
    columns: columns.map((column) => ({
      name: column.name,
      dataType: column.dataType,
      used: true,
    })),
  });
  addEdge(ctx, previous, nodeId);
  return columns;
}

type Insert = Extract<Statement, { type: "insert" }>;

/** The columns an INSERT fills: the ones it names, or every column; a name the table lacks is said. */
function insertColumns(
  ctx: Context,
  statement: Insert,
  table: SchemaTable | null,
): readonly SchemaColumn[] {
  // The table's columns by name, case aside; the first of a name where two share one.
  const columnByName = new Map(
    (table?.columns ?? []).toReversed().map((column) => [column.name.toLowerCase(), column]),
  );
  if (table !== null && statement.columns !== null) {
    for (const name of statement.columns) {
      if (!columnByName.has(name.toLowerCase())) {
        warn(ctx, `"${table.name}" has no column "${name}"`, statement.range);
      }
    }
  }
  if (statement.columns === null) return table?.columns ?? [];
  return statement.columns.map(
    (name) => columnByName.get(name.toLowerCase()) ?? { name, dataType: "", nullable: true },
  );
}

/** The rows of `VALUES`, every cell's placeholders typed by the column it fills. */
function valuesSource(
  typing: Typing,
  statement: Insert,
  source: Extract<Insert["source"], { type: "values" }>,
  columns: readonly SchemaColumn[],
  checked: boolean,
): string {
  const { ctx } = typing;
  for (const row of source.rows) {
    if (checked && row.length !== columns.length && columns.length > 0) {
      warn(ctx, `${row.length} values for ${columns.length} columns`, source.range);
    }
    for (const [index, cell] of row.entries()) {
      const column = columns[index];
      const expected =
        column === undefined || column.dataType === "" ? null : typeOfColumn(ctx, column);
      collectParams(
        typing,
        cell,
        expected,
        column === undefined ? "VALUES" : `${statement.table.name}.${column.name}`,
      );
    }
  }
  return addNode(ctx, {
    kind: "values",
    label: "VALUES",
    details: [`${source.rows.length} ${source.rows.length === 1 ? "row" : "rows"}`],
    range: source.range,
    scope: "main",
    columns: columns.map((column) => ({
      name: column.name,
      dataType: column.dataType === "" ? null : column.dataType,
      used: true,
    })),
  });
}

/** Where an INSERT's rows come from: `VALUES`, a query, or `DEFAULT VALUES`. */
function insertSource(
  typing: Typing,
  statement: Insert,
  columns: readonly SchemaColumn[],
  checked: boolean,
): string {
  const { ctx } = typing;
  const { source } = statement;
  if (source.type === "values") return valuesSource(typing, statement, source, columns, checked);
  if (source.type === "query") {
    const built = buildQuery(ctx, source.query, typing.scope, "main");
    if (checked && built.known && built.columns.length !== columns.length && columns.length > 0) {
      warn(
        ctx,
        `The query yields ${built.columns.length} columns for ${columns.length} target columns`,
        source.range,
      );
    }
    return built.nodeId;
  }
  return addNode(ctx, {
    kind: "values",
    label: "DEFAULT VALUES",
    details: [],
    range: source.range,
    scope: "main",
    columns: [],
  });
}

export function buildInsert(ctx: Context, statement: Insert): readonly Resolved[] {
  const root: Scope = { relations: [], outer: null, ctes: new Map() };
  const scope = statement.ctes.length === 0 ? root : buildCtes(ctx, statement.ctes, false, root);
  const table = lookupTable(ctx, statement.table);
  const columns = insertColumns(ctx, statement, table);
  const insertScope: Scope = { relations: [], outer: null, ctes: scope.ctes };
  const typing: Typing = { ctx, scope: insertScope, aliases: null, lookups: new Map() };
  const sourceId = insertSource(typing, statement, columns, table !== null);
  const target = targetRelation(
    ctx,
    statement.table,
    statement.alias,
    statement.table.range,
    scope,
    "main",
  );
  const insertId = addNode(ctx, {
    kind: "insert",
    label: `INSERT INTO ${statement.table.name}`,
    details: [
      ...(statement.columns === null ? [] : [`(${statement.columns.join(", ")})`]),
      ...(statement.onConflict === null ? [] : [snippet(ctx, statement.onConflict, 80)]),
    ],
    range: statement.range,
    scope: "main",
    columns: [],
  });
  addEdge(ctx, sourceId, insertId);
  addEdge(ctx, target.nodeId, insertId, "target");
  for (const column of columns) {
    for (const relation of target.relations) relation.used.add(column.name);
  }
  return buildReturning(
    ctx,
    statement.returning,
    insertId,
    { relations: target.relations, outer: null, ctes: scope.ctes },
    "main",
  );
}

// FROM: the relations a query reads, and the joins between them.
import type { FromItem, TableName } from "../ast.js";
import { toTsType } from "../types.js";
import { addEdge, addNode, snippet, warn } from "./context.js";
import type { Context, Relation, Resolved, Scope, Typing } from "./context.js";
import type { SchemaTable } from "./model.js";
import { collectParams } from "./params.js";
import { typeOf } from "./typing.js";

export type FromResult = { readonly nodeId: string; readonly relations: readonly Relation[] };

export function lookupTable(ctx: Context, name: TableName): SchemaTable | null {
  return ctx.tables.get(name.name.toLowerCase()) ?? null;
}

export function tableRelation(
  ctx: Context,
  item: Extract<FromItem, { type: "table" }>,
  scope: Scope,
  scopeName: string,
): FromResult {
  const cte =
    scope.ctes.get(item.table.name.toLowerCase()) ?? findCte(scope.outer, item.table.name);
  const alias = item.alias ?? item.table.name;
  if (cte !== null && item.table.schema === null) {
    const relation: Relation = {
      key: alias.toLowerCase(),
      display: alias,
      nodeId: cte.nodeId,
      columns: cte.columns,
      known: cte.columns.length > 0,
      tableName: null,
      outerNullable: false,
      used: new Set(),
    };
    return { nodeId: cte.nodeId, relations: [relation] };
  }
  const table = lookupTable(ctx, item.table);
  const known = table !== null;
  const display =
    item.table.schema === null ? item.table.name : `${item.table.schema}.${item.table.name}`;
  if (!known) {
    warn(
      ctx,
      `Unknown table "${display}"`,
      item.table.range,
      ctx.tables.size === 0 ? "info" : "warning",
    );
  }
  const tableName = table?.name ?? item.table.name;
  const schemaColumns = table?.columns ?? [];
  const columns: Resolved[] = schemaColumns.map((column) => ({
    dataType: column.dataType,
    tsType: toTsType(ctx.dialect, column.dataType),
    nullable: column.nullable,
    name: column.name,
    expression: column.name,
    sources: [{ table: tableName, column: column.name }],
  }));
  const nodeId = addNode(ctx, {
    kind: "table",
    label: item.alias === null ? display : `${display} AS ${item.alias}`,
    details: known ? [] : ["not in the schema"],
    range: item.range,
    scope: scopeName,
    columns: columns.map((column) => ({
      name: column.name,
      dataType: column.dataType,
      used: false,
    })),
  });
  const used = new Set<string>();
  ctx.refs.push({
    nodeId,
    name: tableName,
    alias: item.alias,
    scope: scopeName,
    known,
    range: item.table.range,
    used,
    schemaColumns,
  });
  const relation: Relation = {
    key: alias.toLowerCase(),
    display: alias,
    nodeId,
    columns,
    known,
    tableName,
    outerNullable: false,
    used,
  };
  return { nodeId, relations: [relation] };
}

function findCte(
  scope: Scope | null,
  name: string,
): { readonly nodeId: string; readonly columns: readonly Resolved[] } | null {
  if (scope === null) return null;
  return scope.ctes.get(name.toLowerCase()) ?? findCte(scope.outer, name);
}

function buildFromItem(ctx: Context, item: FromItem, scope: Scope, scopeName: string): FromResult {
  switch (item.type) {
    case "table":
      return tableRelation(ctx, item, scope, scopeName);
    case "subquery":
      return subqueryRelation(ctx, item, scope, scopeName);
    case "function":
      return functionRelation(ctx, item, scopeName);
    case "join":
      return joinRelation(ctx, item, scope, scopeName);
    default:
      return { nodeId: "", relations: [] };
  }
}

function subqueryRelation(
  ctx: Context,
  item: Extract<FromItem, { type: "subquery" }>,
  scope: Scope,
  scopeName: string,
): FromResult {
  const alias = item.alias ?? "subquery";
  const built = ctx.buildQuery(
    ctx,
    item.query,
    item.lateral ? scope : { relations: [], outer: scope, ctes: new Map() },
    alias,
  );
  const nodeId = addNode(ctx, {
    kind: "subquery",
    label: alias,
    details: [],
    range: item.range,
    scope: scopeName,
    columns: built.columns.map((column) => ({
      name: column.name,
      dataType: column.dataType,
      used: false,
    })),
  });
  addEdge(ctx, built.nodeId, nodeId);
  const relation: Relation = {
    key: alias.toLowerCase(),
    display: alias,
    nodeId,
    columns: built.columns,
    known: built.known,
    tableName: null,
    outerNullable: false,
    used: new Set(),
  };
  return { nodeId, relations: [relation] };
}

function functionRelation(
  ctx: Context,
  item: Extract<FromItem, { type: "function" }>,
  scopeName: string,
): FromResult {
  const alias = item.alias ?? (item.call.type === "call" ? item.call.name : "function");
  const nodeId = addNode(ctx, {
    kind: "function",
    label: snippet(ctx, item.call.range, 60),
    details: [],
    range: item.range,
    scope: scopeName,
    columns: [],
  });
  const relation: Relation = {
    key: alias.toLowerCase(),
    display: alias,
    nodeId,
    columns: [],
    known: false,
    tableName: null,
    outerNullable: false,
    used: new Set(),
  };
  return { nodeId, relations: [relation] };
}

function joinRelation(
  ctx: Context,
  item: Extract<FromItem, { type: "join" }>,
  scope: Scope,
  scopeName: string,
): FromResult {
  const left = buildFromItem(ctx, item.left, scope, scopeName);
  const right = buildFromItem(
    ctx,
    item.right,
    { relations: left.relations, outer: scope, ctes: new Map() },
    scopeName,
  );
  const leftRelations =
    item.joinType === "RIGHT" || item.joinType === "FULL"
      ? left.relations.map((relation) => ({ ...relation, outerNullable: true }))
      : left.relations;
  const rightRelations =
    item.joinType === "LEFT" || item.joinType === "FULL"
      ? right.relations.map((relation) => ({ ...relation, outerNullable: true }))
      : right.relations;
  const relations = [...leftRelations, ...rightRelations];
  const joinScope: Scope = { relations, outer: scope, ctes: new Map() };
  const typing: Typing = { ctx, scope: joinScope, aliases: null, lookups: new Map() };
  const label = `${item.natural ? "NATURAL " : ""}${item.joinType} JOIN`;
  const details = joinDetails(ctx, item);
  if (item.on !== null) {
    typeOf(typing, item.on);
    collectParams(typing, item.on, null, snippet(ctx, item.on.range));
  }
  for (const name of item.using ?? []) {
    for (const relation of [...left.relations, ...right.relations]) relation.used.add(name);
  }
  const nodeId = addNode(ctx, {
    kind: "join",
    label,
    details,
    range: item.on?.range ?? item.range,
    scope: scopeName,
    columns: [],
  });
  addEdge(ctx, left.nodeId, nodeId, item.joinType === "RIGHT" ? "optional" : null);
  addEdge(ctx, right.nodeId, nodeId, item.joinType === "LEFT" ? "optional" : null);
  return { nodeId, relations };
}

/** What a join is on, for its node: `ON ...`, `USING (...)`, or nothing. */
function joinDetails(ctx: Context, item: Extract<FromItem, { type: "join" }>) {
  if (item.on !== null) return [`ON ${snippet(ctx, item.on.range)}`];
  return item.using === null ? [] : [`USING (${item.using.join(", ")})`];
}

export function buildFrom(
  ctx: Context,
  items: readonly FromItem[],
  scope: Scope,
  scopeName: string,
): FromResult | null {
  const first = items[0];
  if (first === undefined) return null;
  const results = items.map((item) => buildFromItem(ctx, item, scope, scopeName));
  const relations = results.flatMap((result) => result.relations);
  if (results.length === 1) return { nodeId: results[0]?.nodeId ?? "", relations };
  const nodeId = addNode(ctx, {
    kind: "join",
    label: "CROSS JOIN",
    details: [`${results.length} sources listed in FROM`],
    range: null,
    scope: scopeName,
    columns: [],
  });
  for (const result of results) addEdge(ctx, result.nodeId, nodeId);
  return { nodeId, relations };
}

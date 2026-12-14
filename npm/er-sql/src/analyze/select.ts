// SELECT: the projection and the clauses after it.
import type { Expr, OrderItem, Query, Range, SelectCore, SelectItem } from "../ast.js";
import { UNKNOWN, addEdge, addNode, nextId, numberType, snippet, warn } from "./context.js";
import type { Built, Context, Resolved, Scope, TypeInfo, Typing } from "./context.js";
import { buildFrom } from "./from.js";
import { collectParams } from "./params.js";
import { findRelation } from "./resolve.js";
import { childExpressions, hasAggregate, isAggregateCall, subqueriesOf, typeOf } from "./typing.js";

/** The name a driver gives an unaliased select item. */
export function outputName(ctx: Context, item: SelectItem): string {
  if (item.alias !== null) return item.alias;
  const { expr } = item;
  if (expr.type === "column") return expr.name;
  if (ctx.dialect === "postgresql") {
    if (expr.type === "call") return expr.name.toLowerCase().split(".").at(-1) ?? "column";
    if (expr.type === "cast") {
      return (
        expr.to
          .toLowerCase()
          .replace(/\(.*\)/u, "")
          .split(" ")[0] ?? "column"
      );
    }
    if (expr.type === "case") return "case";
    if (expr.type === "literal" && expr.kind === "boolean") return "bool";
    return "?column?";
  }
  return snippet(ctx, expr.range, 200);
}

export function expandStar(
  ctx: Context,
  scope: Scope,
  expr: Extract<Expr, { type: "star" }>,
): { readonly columns: readonly Resolved[]; readonly known: boolean } {
  const relations =
    expr.table === null
      ? scope.relations
      : [findRelation(scope, expr.table)].filter((relation) => relation !== null);
  if (expr.table !== null && relations.length === 0) {
    warn(ctx, `"${expr.table}" is not a table or alias in scope`, expr.range);
    return { columns: [], known: false };
  }
  const columns = relations.flatMap((relation) =>
    relation.columns.map((column) => {
      relation.used.add(column.name);
      return { ...column, nullable: relation.outerNullable ? true : column.nullable };
    }),
  );
  return { columns, known: relations.every((relation) => relation.known) };
}

/** The nodes in a query after the projection — DISTINCT, ORDER BY, LIMIT — are shared by SELECT and set operations. */
export function buildTail(
  ctx: Context,
  query: Query,
  from: Built,
  scope: Scope,
  scopeName: string,
  aliases: ReadonlyMap<string, TypeInfo>,
): Built {
  const orderNode = (previous: string): string => {
    if (query.orderBy.length === 0) return previous;
    const typing: Typing = { ctx, scope, aliases, lookups: new Map() };
    for (const item of query.orderBy) {
      typeOf(typing, item.expr);
      collectParams(typing, item.expr, null, snippet(ctx, item.range));
    }
    const range = orderRange(query.orderBy);
    const nodeId = addNode(ctx, {
      kind: "sort",
      label: "ORDER BY",
      details: query.orderBy.map(
        (item) =>
          `${snippet(ctx, item.expr.range, 60)}${item.direction === null ? "" : ` ${item.direction}`}`,
      ),
      range,
      scope: scopeName,
      columns: [],
    });
    addEdge(ctx, previous, nodeId);
    return nodeId;
  };
  const limitNode = (previous: string): string => {
    if (query.limit === null && query.offset === null) return previous;
    const typing: Typing = { ctx, scope, aliases, lookups: new Map() };
    const details = [
      ...(query.limit === null ? [] : [`LIMIT ${snippet(ctx, query.limit.range)}`]),
      ...(query.offset === null ? [] : [`OFFSET ${snippet(ctx, query.offset.range)}`]),
    ];
    if (query.limit !== null) {
      collectParams(
        typing,
        query.limit,
        numberType(ctx, false, []),
        `LIMIT ${snippet(ctx, query.limit.range)}`,
      );
    }
    if (query.offset !== null) {
      collectParams(
        typing,
        query.offset,
        numberType(ctx, false, []),
        `OFFSET ${snippet(ctx, query.offset.range)}`,
      );
    }
    const range = query.limit?.range ?? query.offset?.range ?? null;
    const nodeId = addNode(ctx, {
      kind: "limit",
      label: query.limit === null ? "OFFSET" : "LIMIT",
      details,
      range,
      scope: scopeName,
      columns: [],
    });
    addEdge(ctx, previous, nodeId);
    return nodeId;
  };
  return { ...from, nodeId: limitNode(orderNode(from.nodeId)) };
}

function orderRange(items: readonly OrderItem[]): Range | null {
  const first = items[0];
  const last = items.at(-1);
  return first === undefined || last === undefined
    ? null
    : { start: first.range.start, end: last.range.end };
}

export function selectRange(items: readonly SelectItem[]): Range | null {
  const first = items[0];
  const last = items.at(-1);
  return first === undefined || last === undefined
    ? null
    : { start: first.range.start, end: last.range.end };
}

export function buildSelect(
  ctx: Context,
  core: SelectCore,
  outer: Scope,
  scopeName: string,
): {
  readonly built: Built;
  readonly scope: Scope;
  readonly aliases: ReadonlyMap<string, TypeInfo>;
} {
  const from = buildFrom(ctx, core.from, outer, scopeName);
  const scope: Scope = {
    relations: from?.relations ?? [],
    outer: outer.outer === null && outer.relations.length === 0 ? outer.outer : outer,
    ctes: outer.ctes,
  };
  const chain = { current: from?.nodeId ?? null };
  const link = (nodeId: string) => {
    if (chain.current !== null) addEdge(ctx, chain.current, nodeId);
    chain.current = nodeId;
  };

  if (core.where !== null) link(filterNode(ctx, scope, core.where, scopeName));

  if (isAggregated(core)) link(aggregateNode(ctx, scope, core, scopeName));

  // Select aliases are visible to ORDER BY (and, in SQLite / MySQL, to HAVING); they are typed
  // before HAVING so that both can read them.
  const projectId = nextId(ctx);
  const lookups = new Map(
    core.columns.flatMap((item) =>
      subqueriesOf(item.expr).map((query) => [query, projectId] as const),
    ),
  );
  const typing: Typing = { ctx, scope, aliases: null, lookups };
  const expanded = core.columns.flatMap(
    (item): { readonly resolved: Resolved; readonly known: boolean }[] => {
      if (item.expr.type === "star") {
        const star = expandStar(ctx, scope, item.expr);
        return star.columns.map((column) => ({ resolved: column, known: star.known }));
      }
      const type = typeOf(typing, item.expr);
      collectParams(typing, item.expr, null, snippet(ctx, item.range, 60));
      return [
        {
          resolved: {
            ...type,
            name: outputName(ctx, item),
            expression: snippet(ctx, item.expr.range, 200),
          },
          known: true,
        },
      ];
    },
  );
  const columns = expanded.map((entry) => entry.resolved);
  const aliases = new Map(
    core.columns.flatMap((item, index) =>
      item.alias === null ? [] : [[item.alias.toLowerCase(), columns[index] ?? UNKNOWN] as const],
    ),
  );

  if (core.having !== null) {
    link(havingNode(ctx, scope, aliases, core.having, scopeName));
  }

  ctx.nodes.push({
    id: projectId,
    kind: "project",
    label: core.distinct ? "SELECT DISTINCT" : "SELECT",
    details: projectDetails(columns),
    range: selectRange(core.columns),
    scope: scopeName,
    columns: columns.map((column) => ({
      name: column.name,
      dataType: column.dataType,
      used: true,
    })),
  });
  link(projectId);
  return {
    built: { nodeId: projectId, columns, known: expanded.every((entry) => entry.known) },
    scope,
    aliases,
  };
}

function filterNode(ctx: Context, scope: Scope, where: Expr, scopeName: string) {
  const nodeId = nextId(ctx);
  const typing: Typing = {
    ctx,
    scope,
    aliases: null,
    lookups: new Map(subqueriesOf(where).map((query) => [query, nodeId])),
  };
  const condition = typeOf(typing, where);
  collectParams(typing, where, null, snippet(ctx, where.range));
  ctx.nodes.push({
    id: nodeId,
    kind: "filter",
    label: "WHERE",
    details: [snippet(ctx, where.range)],
    range: where.range,
    scope: scopeName,
    columns: [],
  });
  if (
    condition.tsType !== "unknown" &&
    condition.tsType !== "boolean" &&
    condition.tsType !== "number" &&
    ctx.dialect === "postgresql"
  ) {
    warn(ctx, `WHERE expects a boolean, this condition is ${condition.tsType}`, where.range);
  }
  return nodeId;
}

function isAggregated(core: SelectCore) {
  return (
    core.groupBy.length > 0 ||
    core.having !== null ||
    core.columns.some((item) => hasAggregate(item.expr))
  );
}

function aggregateNode(ctx: Context, scope: Scope, core: SelectCore, scopeName: string) {
  const typing: Typing = { ctx, scope, aliases: null, lookups: new Map() };
  for (const key of core.groupBy) {
    typeOf(typing, key);
    collectParams(typing, key, null, snippet(ctx, key.range));
  }
  const aggregates = core.columns
    .flatMap((item) => aggregateCalls(item.expr))
    .map((call) => snippet(ctx, call.range, 60));
  const details = [
    ...(core.groupBy.length === 0
      ? ["whole result as one group"]
      : [`BY ${core.groupBy.map((key) => snippet(ctx, key.range, 60)).join(", ")}`]),
    ...aggregates,
  ];
  const range =
    core.groupBy.length === 0
      ? null
      : { start: core.groupBy[0]?.range.start ?? 0, end: core.groupBy.at(-1)?.range.end ?? 0 };
  return addNode(ctx, {
    kind: "aggregate",
    label: "GROUP BY",
    details,
    range,
    scope: scopeName,
    columns: [],
  });
}

function havingNode(
  ctx: Context,
  scope: Scope,
  aliases: ReadonlyMap<string, TypeInfo>,
  having: Expr,
  scopeName: string,
) {
  const havingId = nextId(ctx);
  const havingTyping: Typing = {
    ctx,
    scope,
    aliases,
    lookups: new Map(subqueriesOf(having).map((query) => [query, havingId])),
  };
  typeOf(havingTyping, having);
  collectParams(havingTyping, having, null, snippet(ctx, having.range));
  ctx.nodes.push({
    id: havingId,
    kind: "having",
    label: "HAVING",
    details: [snippet(ctx, having.range)],
    range: having.range,
    scope: scopeName,
    columns: [],
  });
  return havingId;
}

/** The output columns, for the node: the first twelve and how many more. */
function projectDetails(columns: readonly Resolved[]) {
  return columns.length > 12
    ? [...columns.slice(0, 12).map((column) => column.name), `… ${columns.length - 12} more`]
    : columns.map((column) => column.name);
}

function aggregateCalls(expr: Expr): readonly Extract<Expr, { type: "call" }>[] {
  if (expr.type === "call" && isAggregateCall(expr)) return [expr];
  return childExpressions(expr).flatMap((child) => aggregateCalls(child));
}

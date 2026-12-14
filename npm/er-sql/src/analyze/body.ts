// A query's body and its CTEs, and the query whole.
import type { Cte, Query, QueryBody } from "../ast.js";
import {
  UNKNOWN,
  addEdge,
  addNode,
  nextId,
  nullableOr,
  snippet,
  sourcesOf,
  warn,
} from "./context.js";
import type { Built, Context, Resolved, Scope, TypeInfo, Typing } from "./context.js";
import { collectParams } from "./params.js";
import { buildSelect, buildTail } from "./select.js";
import { typeOf } from "./typing.js";

function buildBody(
  ctx: Context,
  body: QueryBody,
  scope: Scope,
  scopeName: string,
): {
  readonly built: Built;
  readonly scope: Scope;
  readonly aliases: ReadonlyMap<string, TypeInfo>;
} {
  switch (body.type) {
    case "select":
      return buildSelect(ctx, body, scope, scopeName);
    case "setop": {
      const left = buildBody(ctx, body.left, scope, scopeName);
      const right = buildBody(ctx, body.right, scope, scopeName);
      const columns = left.built.columns.map((column, index) => {
        const other = right.built.columns[index];
        return other === undefined
          ? column
          : { ...column, nullable: nullableOr(column, other), sources: sourcesOf(column, other) };
      });
      if (
        left.built.known &&
        right.built.known &&
        left.built.columns.length !== right.built.columns.length
      ) {
        warn(
          ctx,
          `${body.op}: the left side has ${left.built.columns.length} columns, the right side ${right.built.columns.length}`,
          body.range,
        );
      }
      const nodeId = addNode(ctx, {
        kind: "union",
        label: `${body.op}${body.all ? " ALL" : ""}`,
        details: [],
        range: null,
        scope: scopeName,
        columns: columns.map((column) => ({
          name: column.name,
          dataType: column.dataType,
          used: true,
        })),
      });
      addEdge(ctx, left.built.nodeId, nodeId);
      addEdge(ctx, right.built.nodeId, nodeId);
      return {
        built: { nodeId, columns, known: left.built.known && right.built.known },
        scope: left.scope,
        aliases: left.aliases,
      };
    }
    case "values": {
      const typing: Typing = { ctx, scope, aliases: null, lookups: new Map() };
      const first = body.rows[0] ?? [];
      const columns: Resolved[] = first.map((expr, index) => {
        const types = body.rows
          .map((row) => row[index])
          .filter((cell) => cell !== undefined)
          .map((cell) => typeOf(typing, cell));
        const typed =
          types.find((type) => type.tsType !== "null" && type.tsType !== "unknown") ??
          types[0] ??
          UNKNOWN;
        return {
          dataType: typed.dataType,
          tsType: typed.tsType,
          sources: typed.sources,
          nullable: nullableOr(...types),
          name: `column${index + 1}`,
          expression: snippet(ctx, expr.range, 60),
        };
      });
      for (const row of body.rows) {
        for (const cell of row) collectParams(typing, cell, null, "VALUES");
      }
      const nodeId = addNode(ctx, {
        kind: "values",
        label: "VALUES",
        details: [`${body.rows.length} ${body.rows.length === 1 ? "row" : "rows"}`],
        range: body.range,
        scope: scopeName,
        columns: columns.map((column) => ({
          name: column.name,
          dataType: column.dataType,
          used: true,
        })),
      });
      return { built: { nodeId, columns, known: true }, scope, aliases: new Map() };
    }
    default:
      return { built: { nodeId: "", columns: [], known: false }, scope, aliases: new Map() };
  }
}

export function buildCtes(
  ctx: Context,
  ctes: readonly Cte[],
  recursive: boolean,
  scope: Scope,
): Scope {
  const registered = new Map(scope.ctes);
  for (const cte of ctes) {
    const scopeName = cte.name;
    const inner: Scope = { relations: [], outer: scope.outer, ctes: registered };
    if (recursive) {
      // The anchor's columns are unknown until the CTE is built; a self-reference reads an open relation.
      registered.set(cte.name.toLowerCase(), { nodeId: "", columns: [] });
    }
    const placeholder = recursive ? nextId(ctx) : null;
    if (placeholder !== null) {
      registered.set(cte.name.toLowerCase(), { nodeId: placeholder, columns: [] });
    }
    const built = buildQuery(ctx, cte.query, inner, scopeName);
    const columns =
      cte.columns === null
        ? built.columns
        : built.columns.map((column, index) => ({
            ...column,
            name: cte.columns?.[index] ?? column.name,
          }));
    const node = {
      kind: "cte" as const,
      label: `WITH ${cte.name}`,
      details: [],
      range: cte.range,
      scope: scopeName,
      columns: columns.map((column) => ({
        name: column.name,
        dataType: column.dataType,
        used: false,
      })),
    };
    const nodeId = placeholder ?? addNode(ctx, node);
    if (placeholder !== null) ctx.nodes.push({ id: placeholder, ...node });
    addEdge(ctx, built.nodeId, nodeId);
    registered.set(cte.name.toLowerCase(), { nodeId, columns });
  }
  return { ...scope, ctes: registered };
}

/** A whole query: its CTEs, its body and the sort / limit tail; returns the node the result comes out of. */
export function buildQuery(ctx: Context, query: Query, scope: Scope, scopeName: string): Built {
  const withCtes =
    query.ctes.length === 0 ? scope : buildCtes(ctx, query.ctes, query.recursive, scope);
  const { built, scope: bodyScope, aliases } = buildBody(ctx, query.body, withCtes, scopeName);
  return buildTail(ctx, query, built, bodyScope, scopeName, aliases);
}

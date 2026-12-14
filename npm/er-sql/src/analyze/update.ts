// UPDATE and DELETE.
import type { Statement } from "../ast.js";
import { buildCtes } from "./body.js";
import { addEdge, addNode, nextId, snippet, warn } from "./context.js";
import type { Context, Resolved, Scope, Typing } from "./context.js";
import { buildFrom } from "./from.js";
import { buildReturning, targetRelation } from "./insert.js";
import { collectParams } from "./params.js";
import { columnOf } from "./resolve.js";
import { subqueriesOf, typeOf } from "./typing.js";

export function buildUpdate(
  ctx: Context,
  statement: Extract<Statement, { type: "update" }>,
): readonly Resolved[] {
  const root: Scope = { relations: [], outer: null, ctes: new Map() };
  const scope = statement.ctes.length === 0 ? root : buildCtes(ctx, statement.ctes, false, root);
  const target = targetRelation(
    ctx,
    statement.table,
    statement.alias,
    statement.table.range,
    scope,
    "main",
  );
  const from = buildFrom(
    ctx,
    statement.from,
    { relations: target.relations, outer: null, ctes: scope.ctes },
    "main",
  );
  const relations = [...target.relations, ...(from?.relations ?? [])];
  const rowScope: Scope = { relations, outer: null, ctes: scope.ctes };
  const chain = { current: target.nodeId };
  if (from !== null) {
    const joinId = addNode(ctx, {
      kind: "join",
      label: "JOIN",
      details: ["FROM"],
      range: null,
      scope: "main",
      columns: [],
    });
    addEdge(ctx, target.nodeId, joinId);
    addEdge(ctx, from.nodeId, joinId);
    chain.current = joinId;
  }
  if (statement.where === null) {
    warn(ctx, "UPDATE without WHERE changes every row", statement.range);
  } else {
    const nodeId = nextId(ctx);
    const typing: Typing = {
      ctx,
      scope: rowScope,
      aliases: null,
      lookups: new Map(subqueriesOf(statement.where).map((query) => [query, nodeId])),
    };
    typeOf(typing, statement.where);
    collectParams(typing, statement.where, null, snippet(ctx, statement.where.range));
    ctx.nodes.push({
      id: nodeId,
      kind: "filter",
      label: "WHERE",
      details: [snippet(ctx, statement.where.range)],
      range: statement.where.range,
      scope: "main",
      columns: [],
    });
    addEdge(ctx, chain.current, nodeId);
    chain.current = nodeId;
  }
  const updateId = nextId(ctx);
  const typing: Typing = {
    ctx,
    scope: rowScope,
    aliases: null,
    lookups: new Map(
      statement.set.flatMap((item) =>
        subqueriesOf(item.value).map((query) => [query, updateId] as const),
      ),
    ),
  };
  const targetTable = target.relations[0];
  for (const item of statement.set) {
    const column = targetTable === undefined ? null : columnOf(targetTable, item.column);
    if (targetTable?.known === true && column === null) {
      warn(ctx, `"${targetTable.display}" has no column "${item.column}"`, item.range);
    }
    targetTable?.used.add(item.column);
    if (item.value.type !== "raw") {
      typeOf(typing, item.value);
      collectParams(
        typing,
        item.value,
        column === null ? null : { ...column, sources: [] },
        `SET ${snippet(ctx, item.range, 60)}`,
      );
    }
  }
  ctx.nodes.push({
    id: updateId,
    kind: "update",
    label: `UPDATE ${statement.table.name}`,
    details: statement.set.map((item) => snippet(ctx, item.range, 60)),
    range: statement.range,
    scope: "main",
    columns: [],
  });
  addEdge(ctx, chain.current, updateId);
  return buildReturning(ctx, statement.returning, updateId, rowScope, "main");
}

export function buildDelete(
  ctx: Context,
  statement: Extract<Statement, { type: "delete" }>,
): readonly Resolved[] {
  const root: Scope = { relations: [], outer: null, ctes: new Map() };
  const scope = statement.ctes.length === 0 ? root : buildCtes(ctx, statement.ctes, false, root);
  const target = targetRelation(
    ctx,
    statement.table,
    statement.alias,
    statement.table.range,
    scope,
    "main",
  );
  const using = buildFrom(
    ctx,
    statement.using,
    { relations: target.relations, outer: null, ctes: scope.ctes },
    "main",
  );
  const relations = [...target.relations, ...(using?.relations ?? [])];
  const rowScope: Scope = { relations, outer: null, ctes: scope.ctes };
  const chain = { current: target.nodeId };
  if (using !== null) {
    const joinId = addNode(ctx, {
      kind: "join",
      label: "JOIN",
      details: ["USING"],
      range: null,
      scope: "main",
      columns: [],
    });
    addEdge(ctx, target.nodeId, joinId);
    addEdge(ctx, using.nodeId, joinId);
    chain.current = joinId;
  }
  if (statement.where === null) {
    warn(ctx, "DELETE without WHERE removes every row", statement.range);
  } else {
    const nodeId = nextId(ctx);
    const typing: Typing = {
      ctx,
      scope: rowScope,
      aliases: null,
      lookups: new Map(subqueriesOf(statement.where).map((query) => [query, nodeId])),
    };
    typeOf(typing, statement.where);
    collectParams(typing, statement.where, null, snippet(ctx, statement.where.range));
    ctx.nodes.push({
      id: nodeId,
      kind: "filter",
      label: "WHERE",
      details: [snippet(ctx, statement.where.range)],
      range: statement.where.range,
      scope: "main",
      columns: [],
    });
    addEdge(ctx, chain.current, nodeId);
    chain.current = nodeId;
  }
  const deleteId = addNode(ctx, {
    kind: "delete",
    label: `DELETE FROM ${statement.table.name}`,
    details: [],
    range: statement.range,
    scope: "main",
    columns: [],
  });
  addEdge(ctx, chain.current, deleteId);
  return buildReturning(ctx, statement.returning, deleteId, rowScope, "main");
}

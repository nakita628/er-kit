// The output: the row type, the parameters in order, and the finished analysis of a statement.
import type { Range } from "../ast.js";
import type { Context, Resolved, TypeInfo } from "./context.js";
import type { Parameter, StatementAnalysis, StatementKind } from "./model.js";

function tsUnion(type: TypeInfo) {
  const base = type.tsType === "null" ? "null" : type.tsType;
  if (type.nullable === true && base !== "null" && base !== "unknown") return `${base} | null`;
  return base;
}

function rowTypeOf(columns: readonly Resolved[], kind: StatementKind) {
  if (columns.length === 0) return kind === "select" ? "{}" : "never";
  return `{ ${columns.map((column) => `${/^[A-Za-z_$][A-Za-z0-9_$]*$/u.test(column.name) ? column.name : JSON.stringify(column.name)}: ${tsUnion(column)}`).join("; ")} }`;
}

/** Placeholders in the order a driver binds them: positional as written, `$n` by number, named by first appearance. */
function orderParams(ctx: Context): readonly Parameter[] {
  const numbered = ctx.params.every((param) => /^\$\d+$/u.test(param.placeholder));
  const named =
    ctx.params.length > 0 &&
    ctx.params.every((param) => /^[:@$][A-Za-z_]/u.test(param.placeholder));
  const sorted = [...ctx.params].toSorted((a, b) => a.range.start - b.range.start);
  if (numbered) {
    const byIndex = new Map<number, (typeof sorted)[number]>();
    for (const param of sorted) {
      const index = Number(param.placeholder.slice(1));
      const existing = byIndex.get(index);
      if (
        existing === undefined ||
        (existing.type.tsType === "unknown" && param.type.tsType !== "unknown")
      ) {
        byIndex.set(index, param);
      }
    }
    return [...byIndex.entries()]
      .toSorted((a, b) => a[0] - b[0])
      .map(([index, param]) => ({
        index,
        placeholder: param.placeholder,
        dataType: param.type.dataType,
        tsType: param.type.tsType,
        nullable: param.type.nullable,
        context: param.context,
      }));
  }
  if (named) {
    const byName = new Map<string, (typeof sorted)[number]>();
    for (const param of sorted) {
      const existing = byName.get(param.placeholder);
      if (
        existing === undefined ||
        (existing.type.tsType === "unknown" && param.type.tsType !== "unknown")
      ) {
        byName.set(param.placeholder, param);
      }
    }
    return [...byName.values()].map((param, index) => ({
      index: index + 1,
      placeholder: param.placeholder,
      dataType: param.type.dataType,
      tsType: param.type.tsType,
      nullable: param.type.nullable,
      context: param.context,
    }));
  }
  return sorted.map((param, index) => ({
    index: index + 1,
    placeholder: param.placeholder,
    dataType: param.type.dataType,
    tsType: param.type.tsType,
    nullable: param.type.nullable,
    context: param.context,
  }));
}

/** A parameter's TypeScript type, `| null` where it may be NULL. */
function paramType(param: Parameter) {
  return tsUnion({
    dataType: param.dataType,
    tsType: param.tsType,
    nullable: param.nullable,
    sources: [],
  });
}

function paramsTypeOf(params: readonly Parameter[]) {
  if (params.length === 0) return "[]";
  const named = params.every((param) => /^[:@$][A-Za-z_]/u.test(param.placeholder));
  if (named) {
    return `{ ${params.map((param) => `${param.placeholder.slice(1)}: ${paramType(param)}`).join("; ")} }`;
  }
  return `[${params.map((param) => paramType(param)).join(", ")}]`;
}

export function finish(
  ctx: Context,
  kind: StatementKind,
  range: Range,
  columns: readonly Resolved[],
): StatementAnalysis {
  const parameters = orderParams(ctx);
  const refByNode = new Map(ctx.refs.toReversed().map((ref) => [ref.nodeId, ref]));
  const nodes = ctx.nodes.map((node) => {
    const ref = refByNode.get(node.id);
    if (ref === undefined) return node;
    const used = new Set([...ref.used].map((name) => name.toLowerCase()));
    return {
      ...node,
      columns: node.columns.map((column) => ({
        ...column,
        used: used.has(column.name.toLowerCase()),
      })),
    };
  });
  return {
    kind,
    text: ctx.text.slice(range.start, range.end),
    range,
    nodes,
    edges: ctx.edges,
    tables: ctx.refs.map((ref) => ({
      nodeId: ref.nodeId,
      name: ref.name,
      alias: ref.alias,
      scope: ref.scope,
      known: ref.known,
      columnsUsed: [...ref.used].filter(
        (name, index, all) =>
          all.findIndex((other) => other.toLowerCase() === name.toLowerCase()) === index,
      ),
      range: ref.range,
    })),
    columns: columns.map((column) => ({
      name: column.name,
      expression: column.expression,
      dataType: column.dataType,
      tsType: column.tsType,
      nullable: column.nullable,
      sources: column.sources,
    })),
    parameters,
    diagnostics: ctx.diagnostics,
    rowType: rowTypeOf(columns, kind),
    paramsType: paramsTypeOf(parameters),
  };
}

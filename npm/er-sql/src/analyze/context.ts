// What the analysis carries from clause to clause: the context it fills, the scopes it resolves
// names through, and the small helpers every part of it shares.
import type { Query, Range } from "../ast.js";
import type { Dialect } from "../types.js";
import { literalDataType, toTsType } from "../types.js";
import type {
  ColumnSource,
  Diagnostic,
  GraphEdge,
  GraphNode,
  SchemaColumn,
  SchemaTable,
} from "./model.js";

export type TypeInfo = {
  readonly dataType: string | null;
  readonly tsType: string;
  readonly nullable: boolean | null;
  readonly sources: readonly ColumnSource[];
};

export type Resolved = TypeInfo & { readonly name: string; readonly expression: string };

export type Relation = {
  /** The name a column reference qualifies with, lowercased. */
  readonly key: string;
  readonly display: string;
  readonly nodeId: string;
  readonly columns: readonly Resolved[];
  /** Whether the column list is complete, so an unknown column is a mistake rather than a gap. */
  readonly known: boolean;
  /** The base table for lineage of an unknown column, when there is one. */
  readonly tableName: string | null;
  readonly outerNullable: boolean;
  readonly used: Set<string>;
};

export type Scope = {
  readonly relations: readonly Relation[];
  readonly outer: Scope | null;
  readonly ctes: ReadonlyMap<
    string,
    { readonly nodeId: string; readonly columns: readonly Resolved[] }
  >;
};

type MutableTableRef = {
  readonly nodeId: string;
  readonly name: string;
  readonly alias: string | null;
  readonly scope: string;
  readonly known: boolean;
  readonly range: Range;
  readonly used: Set<string>;
  readonly schemaColumns: readonly SchemaColumn[];
};

export type Context = {
  readonly dialect: Dialect;
  readonly text: string;
  readonly tables: ReadonlyMap<string, SchemaTable>;
  readonly nodes: GraphNode[];
  readonly edges: GraphEdge[];
  readonly refs: MutableTableRef[];
  readonly diagnostics: Diagnostic[];
  readonly params: {
    readonly placeholder: string;
    readonly type: TypeInfo;
    readonly context: string;
    readonly range: Range;
  }[];
  counter: number;
  /**
   * Builds a query found inside another: a subquery, a derived table, a CTE. Handed in rather than
   * imported, so the typing and the FROM clause, which meet subqueries, do not import the SELECT
   * that imports them.
   */
  readonly buildQuery: (ctx: Context, query: Query, scope: Scope, scopeName: string) => Built;
};

export const UNKNOWN: TypeInfo = { dataType: null, tsType: "unknown", nullable: null, sources: [] };

export function nextId(ctx: Context) {
  ctx.counter += 1;
  return `n${ctx.counter}`;
}

/**
 * The text of a node with its whitespace collapsed, cut to `limit` with an ellipsis. It is read
 * for every expression a placeholder may sit in, so it stops reading once it has enough rather
 * than collapsing the whole range first: a long chain of conditions is read once per term, not
 * once per term for the whole chain.
 */
export function snippet(ctx: Context, range: Range | null, limit = 120): string {
  if (range === null) return "";
  let text = "";
  // A run of whitespace becomes one space, written only when a word follows it, so what is read
  // is the trimmed text from its start.
  let pendingSpace = false;
  for (let at = range.start; at < range.end && text.length <= limit; at += 1) {
    const char = ctx.text[at] ?? "";
    if (/\s/u.test(char)) {
      pendingSpace = text.length > 0;
    } else {
      text += pendingSpace ? ` ${char}` : char;
      pendingSpace = false;
    }
  }
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text;
}

export function addNode(ctx: Context, node: Omit<GraphNode, "id">): string {
  const id = nextId(ctx);
  ctx.nodes.push({ id, ...node });
  return id;
}

export function addEdge(
  ctx: Context,
  source: string,
  target: string,
  label: string | null = null,
  kind: "flow" | "lookup" = "flow",
): void {
  ctx.edges.push({ id: `${source}->${target}:${ctx.edges.length}`, source, target, label, kind });
}

export function warn(
  ctx: Context,
  message: string,
  range: Range | null,
  severity: Diagnostic["severity"] = "warning",
): void {
  ctx.diagnostics.push({ severity, message, range });
}

export function typeOfColumn(ctx: Context, column: SchemaColumn): TypeInfo {
  return {
    dataType: column.dataType,
    tsType: toTsType(ctx.dialect, column.dataType),
    nullable: column.nullable,
    sources: [],
  };
}

export function nullableOr(...types: readonly TypeInfo[]): boolean | null {
  if (types.some((type) => type.nullable === true)) return true;
  if (types.every((type) => type.nullable === false)) return false;
  return null;
}

export function withNullable(type: TypeInfo, nullable: boolean | null): TypeInfo {
  return { ...type, nullable };
}

export function booleanType(
  ctx: Context,
  nullable: boolean | null,
  sources: readonly ColumnSource[],
): TypeInfo {
  return {
    dataType: literalDataType(ctx.dialect, "boolean"),
    tsType: toTsType(ctx.dialect, literalDataType(ctx.dialect, "boolean")),
    nullable,
    sources,
  };
}

export function numberType(
  ctx: Context,
  nullable: boolean | null,
  sources: readonly ColumnSource[],
): TypeInfo {
  return { dataType: literalDataType(ctx.dialect, "number"), tsType: "number", nullable, sources };
}

export function stringType(
  ctx: Context,
  nullable: boolean | null,
  sources: readonly ColumnSource[],
): TypeInfo {
  return { dataType: literalDataType(ctx.dialect, "string"), tsType: "string", nullable, sources };
}

export function sourcesOf(...types: readonly TypeInfo[]): readonly ColumnSource[] {
  const seen = new Set<string>();
  return types
    .flatMap((type) => type.sources)
    .filter((source) => {
      const key = `${source.table}.${source.column}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export type Built = {
  readonly nodeId: string;
  readonly columns: readonly Resolved[];
  readonly known: boolean;
};

/** What typing an expression reads: the context, the scope names resolve in, and the select's aliases. */
export type Typing = {
  readonly ctx: Context;
  readonly scope: Scope;
  readonly aliases: ReadonlyMap<string, TypeInfo> | null;
  /** Where nested subqueries hang their output, when they are part of a clause node. */
  readonly lookups: Map<Query, string>;
};

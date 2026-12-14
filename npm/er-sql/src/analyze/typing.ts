// Expression typing: the type, nullability and lineage of an expression.
import type { Expr, Query } from "../ast.js";
import { literalDataType, toTsType } from "../types.js";
import {
  UNKNOWN,
  addEdge,
  booleanType,
  nullableOr,
  numberType,
  sourcesOf,
  stringType,
} from "./context.js";
import type { Context, TypeInfo, Typing } from "./context.js";
import { AGGREGATES } from "./functions.js";
import { resolveColumn } from "./resolve.js";
import { typeOfCall } from "./typing-calls.js";

export function isAggregateCall(expr: Expr): boolean {
  if (expr.type === "call") return expr.over === null && AGGREGATES.has(expr.name.toLowerCase());
  return false;
}

/** Whether an aggregate appears anywhere in the expression (outside subqueries). */
export function hasAggregate(expr: Expr): boolean {
  if (isAggregateCall(expr)) return true;
  return childExpressions(expr).some((child) => hasAggregate(child));
}

export type ExprOf<K extends Expr["type"]> = Extract<Expr, { readonly type: K }>;

/** The expressions that hold no other expression of their own: a subquery's are its own. */
const LEAF_TYPES = ["column", "star", "literal", "param", "exists", "subquery", "raw"] as const;
const LEAVES: ReadonlySet<string> = new Set(LEAF_TYPES);

export function isLeaf(expr: Expr): expr is ExprOf<(typeof LEAF_TYPES)[number]> {
  return LEAVES.has(expr.type);
}

/** The predicates, which are booleans. */
const PREDICATE_TYPES = ["in", "between", "like", "is", "exists"] as const;
const PREDICATES: ReadonlySet<string> = new Set(PREDICATE_TYPES);

function isPredicate(expr: Expr): expr is ExprOf<(typeof PREDICATE_TYPES)[number]> {
  return PREDICATES.has(expr.type);
}

/** What a type cannot be read from: a star, a placeholder, raw text. */
const OPAQUE_TYPES = ["star", "param", "raw"] as const;
const OPAQUE: ReadonlySet<string> = new Set(OPAQUE_TYPES);

function isOpaque(expr: Expr): expr is ExprOf<(typeof OPAQUE_TYPES)[number]> {
  return OPAQUE.has(expr.type);
}

export function childExpressions(expr: Expr): readonly Expr[] {
  return isLeaf(expr) ? [] : branchChildren(expr);
}

function branchChildren(expr: Exclude<Expr, ExprOf<(typeof LEAF_TYPES)[number]>>): readonly Expr[] {
  if (expr.type === "binary") return [expr.left, expr.right];
  if (expr.type === "unary") return [expr.operand];
  if (expr.type === "call") return callChildren(expr);
  if (expr.type === "cast" || expr.type === "is") return [expr.expr];
  if (expr.type === "case") return caseChildren(expr);
  if (expr.type === "in") return [expr.expr, ...(expr.list ?? [])];
  if (expr.type === "between") return [expr.expr, expr.low, expr.high];
  if (expr.type === "like") return [expr.expr, expr.pattern];
  return expr.items;
}

function callChildren(expr: Extract<Expr, { type: "call" }>): readonly Expr[] {
  return [
    ...expr.args,
    ...(expr.over?.partitionBy ?? []),
    ...(expr.over?.orderBy.map((item) => item.expr) ?? []),
  ];
}

function caseChildren(expr: Extract<Expr, { type: "case" }>): readonly Expr[] {
  return [
    ...(expr.operand === null ? [] : [expr.operand]),
    ...expr.whens.flatMap((branch) => [branch.when, branch.result]),
    ...(expr.otherwise === null ? [] : [expr.otherwise]),
  ];
}

/** The subqueries nested directly in an expression (not those inside deeper subqueries). */
export function subqueriesOf(expr: Expr): readonly Query[] {
  if (expr.type === "exists" || expr.type === "subquery") return [expr.query];
  if (expr.type === "in") {
    return [
      ...(expr.subquery === null ? [] : [expr.subquery]),
      ...(expr.expr.type === "column" ? [] : subqueriesOf(expr.expr)),
      ...(expr.list ?? []).flatMap((item) => subqueriesOf(item)),
    ];
  }
  return childExpressions(expr).flatMap((child) => subqueriesOf(child));
}

export function typeOf(t: Typing, expr: Expr): TypeInfo {
  if (isPredicate(expr)) return typeOfPredicate(t, expr);
  if (isOpaque(expr)) return UNKNOWN;
  switch (expr.type) {
    case "column":
      return resolveColumn(t.ctx, t.scope, expr.table, expr.name, expr.range, t.aliases);
    case "literal":
      return typeOfLiteral(t.ctx, expr);
    case "binary":
      return typeOfBinary(t, expr);
    case "unary":
      return typeOfUnary(t, expr);
    case "call":
      return typeOfCall(
        t.ctx,
        expr,
        expr.args.filter((arg) => arg.type !== "star").map((arg) => typeOf(t, arg)),
      );
    case "cast": {
      const inner = typeOf(t, expr.expr);
      return {
        dataType: expr.to,
        tsType: toTsType(t.ctx.dialect, expr.to),
        nullable: inner.nullable,
        sources: inner.sources,
      };
    }
    case "case":
      return typeOfCase(t, expr);
    case "subquery":
      return typeOfSubquery(t, expr);
    case "list": {
      const items = expr.items.map((item) => typeOf(t, item));
      return { ...UNKNOWN, nullable: nullableOr(...items), sources: sourcesOf(...items) };
    }
    default:
      return UNKNOWN;
  }
}

/** IN, BETWEEN, LIKE, IS and EXISTS, which are booleans. */
function typeOfPredicate(t: Typing, expr: ExprOf<(typeof PREDICATE_TYPES)[number]>): TypeInfo {
  const { ctx } = t;
  switch (expr.type) {
    case "in": {
      const left = typeOf(t, expr.expr);
      const items = (expr.list ?? []).map((item) => typeOf(t, item));
      return booleanType(ctx, nullableOr(left, ...items), sourcesOf(left, ...items));
    }
    case "between": {
      const parts = [typeOf(t, expr.expr), typeOf(t, expr.low), typeOf(t, expr.high)];
      return booleanType(ctx, nullableOr(...parts), sourcesOf(...parts));
    }
    case "like": {
      const parts = [typeOf(t, expr.expr), typeOf(t, expr.pattern)];
      return booleanType(ctx, nullableOr(...parts), sourcesOf(...parts));
    }
    case "is": {
      const inner = typeOf(t, expr.expr);
      return booleanType(ctx, false, inner.sources);
    }
    case "exists":
      return booleanType(ctx, false, []);
    default:
      return UNKNOWN;
  }
}

function typeOfLiteral(ctx: Context, expr: Extract<Expr, { type: "literal" }>): TypeInfo {
  if (expr.kind === "null") {
    return { dataType: null, tsType: "null", nullable: true, sources: [] };
  }
  return {
    dataType: literalDataType(ctx.dialect, expr.kind),
    tsType:
      expr.kind === "boolean"
        ? toTsType(ctx.dialect, literalDataType(ctx.dialect, "boolean"))
        : expr.kind,
    nullable: false,
    sources: [],
  };
}

const COMPARISON_OPERATORS = new Set([
  "=",
  "<>",
  "!=",
  "<",
  ">",
  "<=",
  ">=",
  "<=>",
  "~",
  "!~",
  "~*",
  "!~*",
  "@>",
  "<@",
]);

export const ARITHMETIC_OPERATORS: ReadonlySet<string> = new Set([
  "+",
  "-",
  "*",
  "/",
  "%",
  "^",
  "**",
]);

function typeOfBinary(t: Typing, expr: Extract<Expr, { type: "binary" }>): TypeInfo {
  const { ctx } = t;
  const left = typeOf(t, expr.left);
  const right = typeOf(t, expr.right);
  const sources = sourcesOf(left, right);
  const nullable = nullableOr(left, right);
  if (expr.op === "AND" || expr.op === "OR" || expr.op.startsWith("IS ")) {
    return booleanType(ctx, nullable, sources);
  }
  if (COMPARISON_OPERATORS.has(expr.op)) return booleanType(ctx, nullable, sources);
  if (expr.op === "||") return stringType(ctx, nullable, sources);
  if (expr.op === "->" || expr.op === "#>") return { ...UNKNOWN, nullable: true, sources };
  if (expr.op === "->>" || expr.op === "#>>") return stringType(ctx, true, sources);
  if (expr.op === "[]") return { ...UNKNOWN, nullable: true, sources };
  if (ARITHMETIC_OPERATORS.has(expr.op)) {
    // Date arithmetic keeps the date; everything else is a number.
    const dated = [left, right].find((side) => side.tsType === "Date");
    return dated === undefined
      ? numberType(ctx, nullable, sources)
      : { ...dated, nullable, sources };
  }
  return { ...UNKNOWN, nullable, sources };
}

function typeOfUnary(t: Typing, expr: Extract<Expr, { type: "unary" }>): TypeInfo {
  const operand = typeOf(t, expr.operand);
  if (expr.op === "NOT" || expr.op === "!") {
    return booleanType(t.ctx, operand.nullable, operand.sources);
  }
  return { ...operand, tsType: operand.tsType === "unknown" ? "number" : operand.tsType };
}

function typeOfCase(t: Typing, expr: Extract<Expr, { type: "case" }>): TypeInfo {
  const branches = expr.whens.map((branch) => typeOf(t, branch.result));
  const otherwise = expr.otherwise === null ? null : typeOf(t, expr.otherwise);
  const all = [...branches, ...(otherwise === null ? [] : [otherwise])];
  const typed =
    all.find((branch) => branch.tsType !== "null" && branch.tsType !== "unknown") ??
    all[0] ??
    UNKNOWN;
  const conditions = [
    ...(expr.operand === null ? [] : [typeOf(t, expr.operand)]),
    ...expr.whens.map((branch) => typeOf(t, branch.when)),
  ];
  return {
    ...typed,
    nullable: otherwise === null ? true : nullableOr(...all),
    sources: sourcesOf(...all, ...conditions),
  };
}

function typeOfSubquery(t: Typing, expr: Extract<Expr, { type: "subquery" }>): TypeInfo {
  const built = t.ctx.buildQuery(t.ctx, expr.query, t.scope, "subquery");
  const target = t.lookups.get(expr.query);
  if (target !== undefined) addEdge(t.ctx, built.nodeId, target, "scalar", "lookup");
  const first = built.columns[0];
  return first === undefined ? UNKNOWN : { ...first, nullable: true };
}

/** What a function call reads its type from. */

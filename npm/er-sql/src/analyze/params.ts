// Parameters: every placeholder, with the type of what it stands beside.
import type { Expr } from "../ast.js";
import { toTsType } from "../types.js";
import { UNKNOWN, booleanType, numberType, snippet, stringType, withNullable } from "./context.js";
import type { Context, TypeInfo, Typing } from "./context.js";
import { ARITHMETIC_OPERATORS, isLeaf, typeOf } from "./typing.js";
import type { ExprOf } from "./typing.js";

/** Records every placeholder with the type of what it stands beside. */
export function collectParams(
  t: Typing,
  expr: Expr,
  expected: TypeInfo | null,
  context: string,
): void {
  const { ctx } = t;
  if (expr.type === "param") {
    recordParam(ctx, expr, expected, context);
    return;
  }
  if (isLeaf(expr)) return;
  const typeQuietly = quietTyper(t);
  switch (expr.type) {
    case "binary":
      collectBinaryParams(t, expr, typeQuietly);
      return;
    case "in":
      collectInParams(t, expr, typeQuietly);
      return;
    case "between":
      collectBetweenParams(t, expr, typeQuietly);
      return;
    case "like": {
      const text = snippet(ctx, expr.range);
      collectParams(t, expr.expr, stringType(ctx, false, []), text);
      collectParams(t, expr.pattern, stringType(ctx, false, []), text);
      return;
    }
    case "call": {
      const text = snippet(ctx, expr.range);
      for (const arg of expr.args) collectParams(t, arg, null, text);
      return;
    }
    case "cast":
      collectParams(
        t,
        expr.expr,
        { dataType: expr.to, tsType: toTsType(ctx.dialect, expr.to), nullable: false, sources: [] },
        snippet(ctx, expr.range),
      );
      return;
    case "case":
      collectCaseParams(t, expr, typeQuietly);
      return;
    case "unary":
      collectUnaryParams(t, expr);
      return;
    case "is":
      collectParams(t, expr.expr, null, snippet(ctx, expr.range));
      return;
    case "list":
      for (const item of expr.items) collectParams(t, item, null, context);
  }
}

function recordParam(
  ctx: Context,
  expr: ExprOf<"param">,
  expected: TypeInfo | null,
  context: string,
) {
  ctx.params.push({
    placeholder: expr.placeholder,
    type: expected ?? UNKNOWN,
    context,
    range: expr.range,
  });
}

function collectUnaryParams(t: Typing, expr: ExprOf<"unary">) {
  const { ctx } = t;
  collectParams(
    t,
    expr.operand,
    expr.op === "NOT" ? booleanType(ctx, false, []) : numberType(ctx, false, []),
    snippet(ctx, expr.range),
  );
}

/**
 * Types the other side of a placeholder. Typing it draws nothing and records nothing: a subquery
 * there is built again on the quiet context, and its own placeholders are collected where it stands.
 */
function quietTyper(t: Typing) {
  const quietTyping: Typing = {
    ...t,
    ctx: { ...t.ctx, diagnostics: [], nodes: [], edges: [], refs: [], params: [] },
  };
  return (candidate: Expr): TypeInfo | null =>
    candidate.type === "param" || candidate.type === "subquery" || candidate.type === "exists"
      ? null
      : typeOf(quietTyping, candidate);
}

type QuietTyper = ReturnType<typeof quietTyper>;

const PARAM_COMPARISONS = new Set(["=", "<>", "!=", "<", ">", "<=", ">=", "<=>"]);

function collectBinaryParams(t: Typing, expr: ExprOf<"binary">, typeQuietly: QuietTyper) {
  const { ctx } = t;
  const placeholder = expr.left.type === "param" || expr.right.type === "param";
  const leftType = placeholder ? typeQuietly(expr.left) : null;
  const rightType = placeholder ? typeQuietly(expr.right) : null;
  const text = snippet(ctx, expr.range);
  collectParams(t, expr.left, besideType(ctx, expr.op, rightType), text);
  collectParams(t, expr.right, besideType(ctx, expr.op, leftType), text);
}

/** The type a placeholder takes from the other side of an operator. */
function besideType(ctx: Context, op: string, other: TypeInfo | null): TypeInfo | null {
  if (PARAM_COMPARISONS.has(op)) {
    return other === null ? null : withNullable(other, op === "<=>" ? other.nullable : false);
  }
  if (ARITHMETIC_OPERATORS.has(op)) {
    return other === null || other.tsType === "unknown" ? numberType(ctx, false, []) : other;
  }
  if (op === "||") return stringType(ctx, false, []);
  return other;
}

function collectInParams(t: Typing, expr: ExprOf<"in">, typeQuietly: QuietTyper) {
  const left = expr.expr.type === "param" ? null : typeQuietly(expr.expr);
  const text = snippet(t.ctx, expr.range);
  collectParams(t, expr.expr, null, text);
  for (const item of expr.list ?? []) {
    collectParams(t, item, left === null ? null : withNullable(left, false), text);
  }
}

function collectBetweenParams(t: Typing, expr: ExprOf<"between">, typeQuietly: QuietTyper) {
  const left = typeQuietly(expr.expr);
  const bound = left === null ? null : withNullable(left, false);
  const text = snippet(t.ctx, expr.range);
  collectParams(t, expr.expr, null, text);
  collectParams(t, expr.low, bound, text);
  collectParams(t, expr.high, bound, text);
}

function collectCaseParams(t: Typing, expr: ExprOf<"case">, typeQuietly: QuietTyper) {
  const { ctx } = t;
  const text = snippet(ctx, expr.range, 60);
  const operand = expr.operand === null ? null : typeQuietly(expr.operand);
  if (expr.operand !== null) collectParams(t, expr.operand, null, text);
  for (const branch of expr.whens) {
    collectParams(
      t,
      branch.when,
      operand === null ? booleanType(ctx, false, []) : withNullable(operand, false),
      text,
    );
    collectParams(t, branch.result, null, text);
  }
  if (expr.otherwise !== null) collectParams(t, expr.otherwise, null, text);
}

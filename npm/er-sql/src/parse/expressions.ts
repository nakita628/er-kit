// Expressions, by precedence: OR, AND, NOT, comparisons and predicates, concatenation and
// arithmetic. Their leaves are primary.ts's.
import type { Expr } from "../ast.js";
import type { Parser } from "./cursor.js";
import {
  COMPARISON,
  LIKE_WORDS,
  OTHER_OPERATORS,
  acceptPunct,
  acceptWord,
  acceptWords,
  advance,
  atOp,
  atPunct,
  atQueryStart,
  atWord,
  expectPunct,
  expectWord,
  fail,
  parseExprList,
  peek,
  rangeFrom,
} from "./cursor.js";
import { parseUnary } from "./primary.js";
export function parseOr(p: Parser): Expr {
  const start = peek(p).start;
  const first = parseAnd(p);
  return fold(p, start, first, () => (acceptWord(p, "OR") ? "OR" : null), parseAnd);
}

function parseAnd(p: Parser): Expr {
  const start = peek(p).start;
  const first = parseNot(p);
  return fold(p, start, first, () => (acceptWord(p, "AND") ? "AND" : null), parseNot);
}

/** Left-associative binary chain: `first (op next)*`. */
function fold(
  p: Parser,
  start: number,
  first: Expr,
  operator: () => string | null,
  parseNext: (p: Parser) => Expr,
): Expr {
  const op = operator();
  if (op === null) return first;
  const right = parseNext(p);
  return fold(
    p,
    start,
    { type: "binary", op, left: first, right, range: rangeFrom(p, start) },
    operator,
    parseNext,
  );
}

function parseNot(p: Parser): Expr {
  const start = peek(p).start;
  if (acceptWord(p, "NOT")) {
    const operand = parseNot(p);
    return { type: "unary", op: "NOT", operand, range: rangeFrom(p, start) };
  }
  return parseComparison(p);
}

function parseComparison(p: Parser): Expr {
  const start = peek(p).start;
  const left = parseConcat(p);
  return parsePredicate(p, start, left);
}

/** The predicates that follow a value: comparison operators, IS, IN, BETWEEN, LIKE and friends. */
function parsePredicate(p: Parser, start: number, left: Expr): Expr {
  const next =
    parseComparisonPredicate(p, start, left) ??
    parseIsPredicate(p, start, left) ??
    parseNegatablePredicate(p, start, left);
  return next === null ? left : parsePredicate(p, start, next);
}

function parseComparisonPredicate(p: Parser, start: number, left: Expr): Expr | null {
  const token = peek(p);
  if (token.kind !== "op" || !COMPARISON.has(token.text)) return null;
  advance(p);
  // `= ANY (...)` / `= ALL (...)` / `= SOME (...)` qualify the comparison; the operand still reads.
  if (atWord(p, "ANY") || atWord(p, "ALL") || atWord(p, "SOME")) advance(p);
  const right = parseConcat(p);
  return { type: "binary", op: token.text, left, right, range: rangeFrom(p, start) };
}

const IS_VALUES: ReadonlyMap<string, "NULL" | "TRUE" | "FALSE" | "UNKNOWN"> = new Map([
  ["NULL", "NULL"],
  ["TRUE", "TRUE"],
  ["FALSE", "FALSE"],
  ["UNKNOWN", "UNKNOWN"],
] as const);

/** `IS [NOT] NULL` and the like, `IS [NOT] DISTINCT FROM`, and `ISNULL` / `NOTNULL`. */
function parseIsPredicate(p: Parser, start: number, left: Expr): Expr | null {
  if (atWord(p, "ISNULL") || atWord(p, "NOTNULL")) {
    const word = advance(p);
    return {
      type: "is",
      expr: left,
      not: word.text === "NOTNULL",
      value: "NULL",
      range: rangeFrom(p, start),
    };
  }
  if (!atWord(p, "IS")) return null;
  advance(p);
  const not = acceptWord(p, "NOT");
  if (acceptWords(p, "DISTINCT", "FROM")) {
    const right = parseConcat(p);
    return {
      type: "binary",
      op: not ? "IS NOT DISTINCT FROM" : "IS DISTINCT FROM",
      left,
      right,
      range: rangeFrom(p, start),
    };
  }
  const value = advance(p);
  const literal = IS_VALUES.get(value.text);
  if (literal === undefined || value.kind !== "word") {
    fail(p, "Expected NULL, TRUE, FALSE or UNKNOWN after IS");
  }
  return { type: "is", expr: left, not, value: literal, range: rangeFrom(p, start) };
}

/** IN, BETWEEN and LIKE, each of which NOT may come before. */
function parseNegatablePredicate(p: Parser, start: number, left: Expr): Expr | null {
  const negated =
    atWord(p, "NOT") &&
    (atWord(p, "IN", 1) || atWord(p, "BETWEEN", 1) || LIKE_WORDS.has(peek(p, 1).text));
  if (negated) advance(p);
  if (atWord(p, "IN")) return parseInPredicate(p, start, left, negated);
  if (atWord(p, "BETWEEN")) {
    advance(p);
    acceptWord(p, "SYMMETRIC");
    const low = parseConcat(p);
    expectWord(p, "AND");
    const high = parseConcat(p);
    return { type: "between", expr: left, not: negated, low, high, range: rangeFrom(p, start) };
  }
  const like = peek(p);
  if (LIKE_WORDS.has(like.text) && like.kind === "word") {
    advance(p);
    if (like.text === "SIMILAR") expectWord(p, "TO");
    const pattern = parseConcat(p);
    if (acceptWord(p, "ESCAPE")) parseConcat(p);
    return {
      type: "like",
      op: like.text,
      expr: left,
      not: negated,
      pattern,
      range: rangeFrom(p, start),
    };
  }
  if (negated) fail(p, "Expected IN, BETWEEN or LIKE after NOT");
  return null;
}

function parseInPredicate(p: Parser, start: number, left: Expr, negated: boolean): Expr {
  advance(p);
  if (acceptPunct(p, "(")) {
    if (atQueryStart(p)) {
      const query = p.query(p);
      expectPunct(p, ")");
      return {
        type: "in",
        expr: left,
        not: negated,
        list: null,
        subquery: query,
        range: rangeFrom(p, start),
      };
    }
    const list = atPunct(p, ")") ? [] : parseExprList(p);
    expectPunct(p, ")");
    return {
      type: "in",
      expr: left,
      not: negated,
      list,
      subquery: null,
      range: rangeFrom(p, start),
    };
  }
  // `position('a' IN s)` and a bare `x IN y`: one operand on the right.
  const single = parseConcat(p);
  return {
    type: "in",
    expr: left,
    not: negated,
    list: [single],
    subquery: null,
    range: rangeFrom(p, start),
  };
}

function parseConcat(p: Parser): Expr {
  const start = peek(p).start;
  const first = parseAdditive(p);
  return fold(
    p,
    start,
    first,
    () => {
      const token = peek(p);
      if (token.kind === "op" && OTHER_OPERATORS.has(token.text)) {
        advance(p);
        return token.text;
      }
      return null;
    },
    parseAdditive,
  );
}

function parseAdditive(p: Parser): Expr {
  const start = peek(p).start;
  const first = parseMultiplicative(p);
  return fold(
    p,
    start,
    first,
    () => (atOp(p, "+") || atOp(p, "-") ? advance(p).text : null),
    parseMultiplicative,
  );
}

function parseMultiplicative(p: Parser): Expr {
  const start = peek(p).start;
  const first = parseUnary(p);
  return fold(
    p,
    start,
    first,
    () =>
      atOp(p, "*") || atOp(p, "/") || atOp(p, "%") || atOp(p, "^") || atOp(p, "**")
        ? advance(p).text
        : null,
    parseUnary,
  );
}

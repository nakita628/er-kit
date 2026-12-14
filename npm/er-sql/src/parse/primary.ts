// The leaves of an expression: literals, names, calls, windows, CASE, CAST and the unary
// operators before them. A subquery and a nested expression are reached through the cursor
// (`p.query`, `p.expression`), so this does not import the parsers that import it.
import type { CaseBranch, Expr, OrderItem, WindowSpec } from "../ast.js";
import type { Token } from "../tokenize.js";
import type { Parser } from "./cursor.js";
import {
  RESERVED,
  acceptPunct,
  acceptWord,
  acceptWords,
  advance,
  atOp,
  atPunct,
  atQueryStart,
  atWord,
  expectName,
  expectPunct,
  expectWord,
  fail,
  isNameToken,
  nameOf,
  parseExprList,
  parseTypeName,
  peek,
  rangeFrom,
} from "./cursor.js";
function parsePrimary(p: Parser): Expr {
  const token = peek(p);
  const parsed =
    parseLiteralPrimary(p, token) ??
    parseGroupPrimary(p, token) ??
    (token.kind === "word" ? parseKeywordPrimary(p, token) : null);
  if (parsed !== null) return parsed;
  if (isNameToken(token) || (token.kind === "word" && !RESERVED.has(token.text))) {
    return parseNameExpr(p);
  }
  return fail(p, `Unexpected ${token.kind === "eof" ? "end of statement" : `"${token.raw}"`}`);
}

/** A string, a number, a placeholder or `*`. */
function parseLiteralPrimary(p: Parser, token: Token): Expr | null {
  const start = token.start;
  if (token.kind === "string" || token.kind === "number") {
    advance(p);
    return { type: "literal", kind: token.kind, value: token.text, range: rangeFrom(p, start) };
  }
  if (token.kind === "param") {
    advance(p);
    return { type: "param", placeholder: token.text, range: rangeFrom(p, start) };
  }
  if (token.kind === "op" && token.text === "*") {
    advance(p);
    return { type: "star", table: null, range: rangeFrom(p, start) };
  }
  return null;
}

/** `(...)`: a subquery, one expression in parentheses, or a list of them. */
function parseGroupPrimary(p: Parser, token: Token): Expr | null {
  if (token.kind !== "punct" || token.text !== "(") return null;
  const start = token.start;
  advance(p);
  if (atQueryStart(p)) {
    const query = p.query(p);
    expectPunct(p, ")");
    return { type: "subquery", query, range: rangeFrom(p, start) };
  }
  const items = parseExprList(p);
  expectPunct(p, ")");
  const single = items[0];
  return items.length === 1 && single !== undefined
    ? single
    : { type: "list", items, range: rangeFrom(p, start) };
}

/** What a keyword starts: NULL, TRUE, CASE, CAST, EXISTS, NOT, a typed literal, an ARRAY[...]. */
function parseKeywordPrimary(p: Parser, token: Token): Expr | null {
  const start = token.start;
  switch (token.text) {
    case "NULL":
      advance(p);
      return { type: "literal", kind: "null", value: "NULL", range: rangeFrom(p, start) };
    case "TRUE":
    case "FALSE":
      advance(p);
      return {
        type: "literal",
        kind: "boolean",
        value: token.text.toLowerCase(),
        range: rangeFrom(p, start),
      };
    case "CASE":
      return parseCase(p);
    case "CAST":
      return parseCast(p);
    case "EXISTS": {
      advance(p);
      expectPunct(p, "(");
      const query = p.query(p);
      expectPunct(p, ")");
      return { type: "exists", not: false, query, range: rangeFrom(p, start) };
    }
    case "NOT": {
      advance(p);
      const operand = parseUnary(p);
      return { type: "unary", op: "NOT", operand, range: rangeFrom(p, start) };
    }
    case "INTERVAL":
    case "DATE":
    case "TIME":
    case "TIMESTAMP":
      return parseTypedLiteral(p, token);
    case "ARRAY":
      return parseArrayLiteral(p, token);
    default:
      return null;
  }
}

/** `DATE '2024-01-01'`, `INTERVAL '1 day'`: a typed literal. */
function parseTypedLiteral(p: Parser, token: Token): Expr | null {
  if (peek(p, 1).kind !== "string") return null;
  advance(p);
  const literal = advance(p);
  return {
    type: "cast",
    expr: {
      type: "literal",
      kind: "string",
      value: literal.text,
      range: { start: literal.start, end: literal.end },
    },
    to: token.raw,
    range: rangeFrom(p, token.start),
  };
}

/** `ARRAY[1, 2]`. */
function parseArrayLiteral(p: Parser, token: Token): Expr | null {
  if (!atPunct(p, "[", 1)) return null;
  advance(p);
  advance(p);
  const items = atPunct(p, "]") ? [] : parseExprList(p);
  expectPunct(p, "]");
  return {
    type: "call",
    name: "array",
    args: items,
    distinct: false,
    over: null,
    range: rangeFrom(p, token.start),
  };
}

/** `a`, `a.b`, `a.b.c`, `a.*` or a function call `f(...)`. */
export function parseNameExpr(p: Parser): Expr {
  const start = peek(p).start;
  const parts = [nameOf(advance(p))];
  while (atPunct(p, ".")) {
    advance(p);
    if (atOp(p, "*")) {
      advance(p);
      return { type: "star", table: parts.join("."), range: rangeFrom(p, start) };
    }
    const next = advance(p);
    if (next.kind !== "word" && next.kind !== "quoted") fail(p, 'Expected a name after "."');
    parts.push(nameOf(next));
  }
  if (atPunct(p, "(")) return parseCall(p, start, parts.join("."));
  const name = parts.at(-1) ?? "";
  const qualifier = parts.length > 1 ? parts.slice(0, -1).join(".") : null;
  return { type: "column", table: qualifier, name, range: rangeFrom(p, start) };
}

/** The arguments of a call up to its `ORDER BY` / `SEPARATOR` / `)`: `*`, or expressions. */
function parseCallArguments(p: Parser, start: number): Expr[] {
  if (atOp(p, "*")) {
    advance(p);
    return [{ type: "star", table: null, range: rangeFrom(p, start) }];
  }
  const args = [p.expression(p)];
  // `extract(year FROM d)`, `substring(s FROM 1 FOR 2)`, `trim(both 'x' FROM s)`
  while (acceptPunct(p, ",") || atWord(p, "FROM") || atWord(p, "FOR")) {
    if (atWord(p, "FROM") || atWord(p, "FOR")) advance(p);
    args.push(p.expression(p));
  }
  return args;
}

function parseCall(p: Parser, start: number, name: string): Expr {
  expectPunct(p, "(");
  const distinct = acceptWord(p, "DISTINCT");
  if (!distinct) acceptWord(p, "ALL");
  const args: Expr[] = [];
  if (!atPunct(p, ")")) {
    args.push(...parseCallArguments(p, start));
    // `ORDER BY` inside an aggregate (`string_agg(x, ',' ORDER BY x)`) narrows nothing here.
    if (acceptWords(p, "ORDER", "BY")) parseOrderItems(p);
    if (acceptWord(p, "SEPARATOR")) p.expression(p);
  }
  expectPunct(p, ")");
  if (acceptWord(p, "FILTER")) {
    expectPunct(p, "(");
    expectWord(p, "WHERE");
    p.expression(p);
    expectPunct(p, ")");
  }
  if (acceptWord(p, "WITHIN")) {
    expectWord(p, "GROUP");
    expectPunct(p, "(");
    expectWord(p, "ORDER");
    expectWord(p, "BY");
    parseOrderItems(p);
    expectPunct(p, ")");
  }
  const over = acceptWord(p, "OVER") ? parseWindow(p) : null;
  return { type: "call", name, args, distinct, over, range: rangeFrom(p, start) };
}

/** `OVER (PARTITION BY ... ORDER BY ... [frame])` or `OVER name`. */
export function parseWindow(p: Parser): WindowSpec {
  const start = peek(p).start;
  if (!atPunct(p, "(")) {
    expectName(p, "a window name");
    return { partitionBy: [], orderBy: [], range: rangeFrom(p, start) };
  }
  advance(p);
  if (
    isNameToken(peek(p)) &&
    !atWord(p, "PARTITION") &&
    !atWord(p, "ORDER") &&
    !atWord(p, "ROWS") &&
    !atWord(p, "RANGE") &&
    !atWord(p, "GROUPS")
  ) {
    advance(p);
  }
  const partitionBy = acceptWords(p, "PARTITION", "BY") ? parseExprList(p) : [];
  const orderBy = acceptWords(p, "ORDER", "BY") ? parseOrderItems(p) : [];
  // The frame clause narrows nothing the picture shows; skip to the closing parenthesis.
  let depth = 0;
  while (!(depth === 0 && atPunct(p, ")")) && peek(p).kind !== "eof") {
    if (atPunct(p, "(")) depth += 1;
    if (atPunct(p, ")")) depth -= 1;
    advance(p);
  }
  expectPunct(p, ")");
  return { partitionBy, orderBy, range: rangeFrom(p, start) };
}

function parseCase(p: Parser): Expr {
  const start = peek(p).start;
  expectWord(p, "CASE");
  const operand = atWord(p, "WHEN") ? null : p.expression(p);
  const whens: CaseBranch[] = [];
  while (acceptWord(p, "WHEN")) {
    const when = p.expression(p);
    expectWord(p, "THEN");
    const result = p.expression(p);
    whens.push({ when, result });
  }
  if (whens.length === 0) fail(p, "Expected WHEN");
  const otherwise = acceptWord(p, "ELSE") ? p.expression(p) : null;
  expectWord(p, "END");
  return { type: "case", operand, whens, otherwise, range: rangeFrom(p, start) };
}

function parseCast(p: Parser): Expr {
  const start = peek(p).start;
  expectWord(p, "CAST");
  expectPunct(p, "(");
  const expr = p.expression(p);
  expectWord(p, "AS");
  const to = parseTypeName(p);
  expectPunct(p, ")");
  return { type: "cast", expr, to, range: rangeFrom(p, start) };
}

function parseDirection(p: Parser) {
  if (acceptWord(p, "ASC")) return "ASC";
  return acceptWord(p, "DESC") ? "DESC" : null;
}

export function parseOrderItems(p: Parser): OrderItem[] {
  const items: OrderItem[] = [];
  do {
    const start = peek(p).start;
    const expr = p.expression(p);
    const direction = parseDirection(p);
    if (acceptWord(p, "NULLS") && !acceptWord(p, "FIRST") && !acceptWord(p, "LAST")) {
      fail(p, "Expected FIRST or LAST");
    }
    items.push({ expr, direction, range: rangeFrom(p, start) });
  } while (acceptPunct(p, ","));
  return items;
}

export function parseUnary(p: Parser): Expr {
  const start = peek(p).start;
  if (atOp(p, "-") || atOp(p, "+") || atOp(p, "~") || atOp(p, "!")) {
    const op = advance(p).text;
    const operand = parseUnary(p);
    return { type: "unary", op, operand, range: rangeFrom(p, start) };
  }
  return parsePostfix(p, start, parsePrimary(p));
}

/** `::type` casts, `[subscript]`s and `COLLATE` after a primary. */
function parsePostfix(p: Parser, start: number, expr: Expr): Expr {
  if (atOp(p, "::")) {
    advance(p);
    const to = parseTypeName(p);
    return parsePostfix(p, start, { type: "cast", expr, to, range: rangeFrom(p, start) });
  }
  if (atPunct(p, "[")) {
    advance(p);
    const index = p.expression(p);
    if (acceptPunct(p, ":")) p.expression(p);
    expectPunct(p, "]");
    return parsePostfix(p, start, {
      type: "binary",
      op: "[]",
      left: expr,
      right: index,
      range: rangeFrom(p, start),
    });
  }
  if (atWord(p, "COLLATE")) {
    advance(p);
    expectName(p, "a collation");
    return parsePostfix(p, start, expr);
  }
  return expr;
}

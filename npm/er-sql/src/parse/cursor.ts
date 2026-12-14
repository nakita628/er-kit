import type { Expr, Query, Range } from "../ast.js";
// The parser's cursor over the tokens, the words it reads them by, and the helpers that step
// through them.
import type { Token } from "../tokenize.js";
export class ParseFailure extends Error {
  readonly offset: number;
  constructor(message: string, offset: number) {
    super(message);
    this.offset = offset;
  }
}

export type Parser = {
  readonly text: string;
  readonly tokens: readonly Token[];
  pos: number;
  /**
   * A whole expression, and a whole query, parsed from here. Handed in when parsing starts rather
   * than imported, so the leaves of an expression, which hold subqueries and parenthesized
   * expressions, do not import the parsers that import them.
   */
  readonly expression: (p: Parser) => Expr;
  readonly query: (p: Parser) => Query;
};

/** Words that never name a column or table, so they end an expression or an alias. */
export const RESERVED: ReadonlySet<string> = new Set([
  "SELECT",
  "FROM",
  "WHERE",
  "GROUP",
  "HAVING",
  "ORDER",
  "LIMIT",
  "OFFSET",
  "JOIN",
  "ON",
  "USING",
  "AND",
  "OR",
  "NOT",
  "IN",
  "IS",
  "NULL",
  "BETWEEN",
  "CASE",
  "WHEN",
  "THEN",
  "ELSE",
  "END",
  "DISTINCT",
  "UNION",
  "INTERSECT",
  "EXCEPT",
  "WITH",
  "INSERT",
  "INTO",
  "VALUES",
  "UPDATE",
  "SET",
  "DELETE",
  "RETURNING",
  "LEFT",
  "RIGHT",
  "INNER",
  "OUTER",
  "CROSS",
  "FULL",
  "NATURAL",
  "EXISTS",
  "AS",
  "LIKE",
  "ILIKE",
  "FETCH",
  "WINDOW",
  "COLLATE",
]);

export const COMPARISON: ReadonlySet<string> = new Set([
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
]);
export const OTHER_OPERATORS: ReadonlySet<string> = new Set([
  "||",
  "->",
  "->>",
  "#>",
  "#>>",
  "@>",
  "<@",
  "<<",
  ">>",
  "&",
  "|",
  "#",
]);
export const LIKE_WORDS: ReadonlySet<string> = new Set([
  "LIKE",
  "ILIKE",
  "GLOB",
  "REGEXP",
  "MATCH",
  "RLIKE",
  "SIMILAR",
]);
export const SET_OPERATORS: ReadonlySet<string> = new Set(["UNION", "INTERSECT", "EXCEPT"]);
export const JOIN_WORDS: ReadonlySet<string> = new Set([
  "JOIN",
  "LEFT",
  "RIGHT",
  "INNER",
  "CROSS",
  "FULL",
  "NATURAL",
]);

export function peek(p: Parser, ahead = 0): Token {
  const token = p.tokens[p.pos + ahead];
  return token ?? p.tokens.at(-1) ?? { kind: "eof", raw: "", text: "", start: 0, end: 0 };
}

export function advance(p: Parser): Token {
  const token = peek(p);
  if (token.kind !== "eof") p.pos += 1;
  return token;
}

export function fail(p: Parser, message: string): never {
  throw new ParseFailure(message, peek(p).start);
}

export function isWord(token: Token, word: string): boolean {
  return token.kind === "word" && token.text === word;
}

export function atWord(p: Parser, word: string, ahead = 0): boolean {
  return isWord(peek(p, ahead), word);
}

export function atPunct(p: Parser, punct: string, ahead = 0): boolean {
  const token = peek(p, ahead);
  return token.kind === "punct" && token.text === punct;
}

export function atOp(p: Parser, op: string): boolean {
  const token = peek(p);
  return token.kind === "op" && token.text === op;
}

export function acceptWord(p: Parser, word: string): boolean {
  if (!atWord(p, word)) return false;
  advance(p);
  return true;
}

export function acceptPunct(p: Parser, punct: string): boolean {
  if (!atPunct(p, punct)) return false;
  advance(p);
  return true;
}

export function expectWord(p: Parser, word: string): void {
  if (!acceptWord(p, word)) fail(p, `Expected ${word}`);
}

export function expectPunct(p: Parser, punct: string): void {
  if (!acceptPunct(p, punct)) fail(p, `Expected "${punct}"`);
}

/** `A B C` in a row, each accepted only when the whole phrase is there. */
export function acceptWords(p: Parser, ...words: readonly string[]): boolean {
  if (!words.every((word, index) => atWord(p, word, index))) return false;
  for (const _ of words) advance(p);
  return true;
}

export function previousEnd(p: Parser): number {
  return p.tokens[p.pos - 1]?.end ?? 0;
}

export function rangeFrom(p: Parser, start: number): Range {
  return { start, end: previousEnd(p) };
}

/** Whether the token can name something: an identifier, or a word that is not reserved. */
export function isNameToken(token: Token): boolean {
  return token.kind === "quoted" || (token.kind === "word" && !RESERVED.has(token.text));
}

export function nameOf(token: Token): string {
  return token.kind === "quoted" ? token.text : token.raw;
}

export function expectName(p: Parser, what: string): string {
  const token = peek(p);
  if (!isNameToken(token)) fail(p, `Expected ${what}`);
  advance(p);
  return nameOf(token);
}

/** `[AS] alias`, where a bare alias must not be a reserved word. */
export function parseAlias(p: Parser): string | null {
  if (acceptWord(p, "AS")) return expectName(p, "an alias");
  const token = peek(p);
  if (isNameToken(token)) {
    advance(p);
    return nameOf(token);
  }
  return null;
}

export function atQueryStart(p: Parser): boolean {
  return (
    atWord(p, "SELECT") ||
    atWord(p, "WITH") ||
    atWord(p, "VALUES") ||
    (atPunct(p, "(") && atQueryStartAt(p, 1))
  );
}

export function atQueryStartAt(p: Parser, ahead: number): boolean {
  if (atWord(p, "SELECT", ahead) || atWord(p, "WITH", ahead) || atWord(p, "VALUES", ahead)) {
    return true;
  }
  return atPunct(p, "(", ahead) ? atQueryStartAt(p, ahead + 1) : false;
}

/** A type name as written after CAST ... AS or `::`: words, an optional `(n[, m])` and `[]`. */
export function parseTypeName(p: Parser): string {
  const start = peek(p).start;
  const first = advance(p);
  if (first.kind !== "word" && first.kind !== "quoted") fail(p, "Expected a type name");
  while (peek(p).kind === "word" && !RESERVED.has(peek(p).text) && !atPunct(p, ")")) advance(p);
  if (atPunct(p, "(")) {
    advance(p);
    while (!atPunct(p, ")") && peek(p).kind !== "eof") advance(p);
    expectPunct(p, ")");
  }
  while (atPunct(p, "[") && atPunct(p, "]", 1)) {
    advance(p);
    advance(p);
  }
  return p.text.slice(start, previousEnd(p)).replaceAll(/\s+/gu, " ");
}

export function parseExprList(p: Parser): Expr[] {
  const items = [p.expression(p)];
  while (acceptPunct(p, ",")) items.push(p.expression(p));
  return items;
}

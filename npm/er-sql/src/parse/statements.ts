import type { Cte, Expr, InsertSource, Query, Range, Statement } from "../ast.js";
import { tokenize } from "../tokenize.js";
import type { Parser } from "./cursor.js";
import {
  ParseFailure,
  acceptPunct,
  acceptWord,
  acceptWords,
  advance,
  atOp,
  atPunct,
  atQueryStart,
  atQueryStartAt,
  atWord,
  expectName,
  expectPunct,
  expectWord,
  fail,
  isNameToken,
  isWord,
  parseAlias,
  parseExprList,
  peek,
  previousEnd,
  rangeFrom,
} from "./cursor.js";
import { parseOr } from "./expressions.js";
import { parseOrderItems } from "./primary.js";
import {
  parseFromList,
  parseLimit,
  parseNameList,
  parseQuery,
  parseSelectItems,
  parseSetOperation,
  parseTableName,
  parseWith,
} from "./queries.js";
/**
 * A recursive-descent SQL parser over the tokens of `tokenize.ts`. It reads the dialect-neutral
 * core of SQLite, PostgreSQL and MySQL: what an application query is made of. Anything it does
 * not model inside an expression is kept as a `raw` node with its text and range, so an unusual
 * operator or a vendor function changes what the picture can say about a column, never whether
 * there is a picture at all. A statement it cannot read at the clause level is reported as
 * `invalid` with the offset, and parsing resumes at the next `;`.
 */
function parseReturning(p: Parser) {
  return acceptWord(p, "RETURNING") ? parseSelectItems(p) : null;
}

function parseInsert(p: Parser, start: number, ctes: readonly Cte[]): Statement {
  advance(p);
  if (acceptWord(p, "OR")) advance(p);
  acceptWord(p, "IGNORE");
  acceptWord(p, "INTO");
  const table = parseTableName(p);
  const alias =
    atWord(p, "AS") ||
    (isNameToken(peek(p)) &&
      !atWord(p, "VALUES") &&
      !atWord(p, "SELECT") &&
      !atWord(p, "DEFAULT") &&
      !atPunct(p, "("))
      ? parseAlias(p)
      : null;
  const columns = atPunct(p, "(") && !atQueryStartAt(p, 1) ? parseNameList(p) : null;
  const sourceStart = peek(p).start;
  const source: InsertSource = (() => {
    if (acceptWords(p, "DEFAULT", "VALUES")) {
      return { type: "default", range: rangeFrom(p, sourceStart) };
    }
    if (atWord(p, "VALUES")) {
      advance(p);
      const rows: (readonly Expr[])[] = [];
      do {
        expectPunct(p, "(");
        rows.push(atPunct(p, ")") ? [] : parseExprList(p));
        expectPunct(p, ")");
      } while (acceptPunct(p, ","));
      return { type: "values", rows, range: rangeFrom(p, sourceStart) };
    }
    if (atQueryStart(p)) {
      return { type: "query", query: parseQuery(p), range: rangeFrom(p, sourceStart) };
    }
    return fail(p, "Expected VALUES, SELECT or DEFAULT VALUES");
  })();
  const conflictStart = peek(p).start;
  const onConflict = atWord(p, "ON") ? skipConflictClause(p, conflictStart) : null;
  const returning = parseReturning(p);
  return {
    type: "insert",
    ctes,
    table,
    alias,
    columns,
    source,
    onConflict,
    returning,
    range: rangeFrom(p, start),
  };
}

/** `ON CONFLICT ... DO NOTHING | DO UPDATE SET ...` and MySQL's `ON DUPLICATE KEY UPDATE ...`, kept as a range. */
function skipConflictClause(p: Parser, start: number): Range {
  while (!atWord(p, "RETURNING") && !atPunct(p, ";") && peek(p).kind !== "eof") {
    if (atPunct(p, "(")) skipParenthesized(p);
    else advance(p);
  }
  return rangeFrom(p, start);
}

/** From an opening `(` past its matching `)`, whatever it holds. */
function skipParenthesized(p: Parser) {
  advance(p);
  let depth = 1;
  while (depth > 0 && peek(p).kind !== "eof") {
    if (atPunct(p, "(")) depth += 1;
    if (atPunct(p, ")")) depth -= 1;
    advance(p);
  }
}

function parseUpdate(p: Parser, start: number, ctes: readonly Cte[]): Statement {
  advance(p);
  if (acceptWord(p, "OR")) advance(p);
  acceptWord(p, "ONLY");
  const table = parseTableName(p);
  const alias = atWord(p, "SET") ? null : parseAlias(p);
  expectWord(p, "SET");
  const set: { readonly column: string; readonly value: Expr; readonly range: Range }[] = [];
  do {
    const itemStart = peek(p).start;
    const column = expectName(p, "a column name");
    while (atPunct(p, ".")) {
      advance(p);
      expectName(p, "a column name");
    }
    if (!atOp(p, "=")) fail(p, 'Expected "="');
    advance(p);
    const value = acceptWord(p, "DEFAULT")
      ? { type: "raw" as const, text: "DEFAULT", range: rangeFrom(p, itemStart) }
      : parseOr(p);
    set.push({ column, value, range: rangeFrom(p, itemStart) });
  } while (acceptPunct(p, ","));
  const from = acceptWord(p, "FROM") ? parseFromList(p) : [];
  const where = acceptWord(p, "WHERE") ? parseOr(p) : null;
  if (acceptWords(p, "ORDER", "BY")) parseOrderItems(p);
  if (acceptWord(p, "LIMIT")) parseOr(p);
  const returning = parseReturning(p);
  return {
    type: "update",
    ctes,
    table,
    alias,
    set,
    from,
    where,
    returning,
    range: rangeFrom(p, start),
  };
}

function parseDelete(p: Parser, start: number, ctes: readonly Cte[]): Statement {
  advance(p);
  expectWord(p, "FROM");
  acceptWord(p, "ONLY");
  const table = parseTableName(p);
  const alias =
    atWord(p, "USING") || atWord(p, "WHERE") || atWord(p, "RETURNING") ? null : parseAlias(p);
  const using = acceptWord(p, "USING") ? parseFromList(p) : [];
  const where = acceptWord(p, "WHERE") ? parseOr(p) : null;
  if (acceptWords(p, "ORDER", "BY")) parseOrderItems(p);
  if (acceptWord(p, "LIMIT")) parseOr(p);
  const returning = parseReturning(p);
  return {
    type: "delete",
    ctes,
    table,
    alias,
    using,
    where,
    returning,
    range: rangeFrom(p, start),
  };
}

function parseStatement(p: Parser): Statement {
  const start = peek(p).start;
  const first = peek(p);
  if (
    isWord(first, "WITH") ||
    isWord(first, "SELECT") ||
    isWord(first, "VALUES") ||
    atPunct(p, "(")
  ) {
    return parseQueryStatement(p, start);
  }
  if (isWord(first, "INSERT") || isWord(first, "REPLACE")) return parseInsert(p, start, []);
  if (isWord(first, "UPDATE")) return parseUpdate(p, start, []);
  if (isWord(first, "DELETE")) return parseDelete(p, start, []);
  // Anything else (DDL, PRAGMA, EXPLAIN, ...) is passed through whole.
  const keyword = first.kind === "word" ? first.text : first.raw;
  skipToStatementEnd(p);
  return { type: "other", keyword, range: rangeFrom(p, start) };
}

/** A SELECT, or a DML statement after a WITH. */
function parseQueryStatement(p: Parser, start: number): Statement {
  // A WITH may lead a SELECT or a DML statement; peek past it to tell which.
  const { ctes, recursive } = parseWith(p);
  if (ctes.length > 0) {
    if (atWord(p, "INSERT") || atWord(p, "REPLACE")) return parseInsert(p, start, ctes);
    if (atWord(p, "UPDATE")) return parseUpdate(p, start, ctes);
    if (atWord(p, "DELETE")) return parseDelete(p, start, ctes);
  }
  const body = parseSetOperation(p);
  const orderBy = acceptWords(p, "ORDER", "BY") ? parseOrderItems(p) : [];
  const { limit, offset } = parseLimit(p);
  const query: Query = {
    type: "query",
    ctes,
    recursive,
    body,
    orderBy,
    limit,
    offset,
    range: rangeFrom(p, start),
  };
  return { type: "select", query, range: rangeFrom(p, start) };
}

function skipToStatementEnd(p: Parser) {
  let depth = 0;
  while (peek(p).kind !== "eof" && !(depth === 0 && atPunct(p, ";"))) {
    if (atPunct(p, "(")) depth += 1;
    if (atPunct(p, ")")) depth = Math.max(0, depth - 1);
    advance(p);
  }
}

/** Every statement of the text, in order; a statement that fails to parse is `invalid` and parsing resumes at the next `;`. */
export function parseStatements(text: string): readonly Statement[] {
  const tokenized = tokenize(text);
  if (!tokenized.ok) {
    return [
      {
        type: "invalid",
        message: tokenized.error.message,
        offset: tokenized.error.offset,
        range: { start: 0, end: text.length },
      },
    ];
  }
  const p: Parser = {
    text,
    tokens: tokenized.tokens,
    pos: 0,
    expression: parseOr,
    query: parseQuery,
  };
  const statements: Statement[] = [];
  while (peek(p).kind !== "eof") {
    if (acceptPunct(p, ";")) continue;
    const start = peek(p).start;
    try {
      const statement = parseStatement(p);
      if (!atPunct(p, ";") && peek(p).kind !== "eof") {
        fail(p, `Unexpected "${peek(p).raw}"`);
      }
      statements.push(statement);
    } catch (e) {
      if (!(e instanceof ParseFailure)) throw e;
      skipToStatementEnd(p);
      statements.push({
        type: "invalid",
        message: e.message,
        offset: e.offset,
        range: { start, end: Math.max(previousEnd(p), start) },
      });
    }
    acceptPunct(p, ";");
  }
  return statements;
}

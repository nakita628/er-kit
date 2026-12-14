// Queries: WITH, SELECT, set operations, FROM and its joins, GROUP BY, ORDER BY, LIMIT.
import type {
  Cte,
  Expr,
  FromItem,
  JoinType,
  Query,
  QueryBody,
  SelectCore,
  SelectItem,
  TableName,
} from "../ast.js";
import type { Parser } from "./cursor.js";
import {
  JOIN_WORDS,
  SET_OPERATORS,
  acceptPunct,
  acceptWord,
  acceptWords,
  advance,
  atPunct,
  atQueryStartAt,
  atWord,
  expectName,
  expectPunct,
  expectWord,
  fail,
  isNameToken,
  parseAlias,
  parseExprList,
  peek,
  previousEnd,
  rangeFrom,
} from "./cursor.js";
import { parseOr } from "./expressions.js";
import { parseNameExpr, parseOrderItems, parseWindow } from "./primary.js";
export function parseQuery(p: Parser): Query {
  const start = peek(p).start;
  const { ctes, recursive } = parseWith(p);
  const body = parseSetOperation(p);
  const orderBy = acceptWords(p, "ORDER", "BY") ? parseOrderItems(p) : [];
  const { limit, offset } = parseLimit(p);
  return {
    type: "query",
    ctes,
    recursive,
    body,
    orderBy,
    limit,
    offset,
    range: rangeFrom(p, start),
  };
}

export function parseWith(p: Parser): {
  readonly ctes: readonly Cte[];
  readonly recursive: boolean;
} {
  if (!acceptWord(p, "WITH")) return { ctes: [], recursive: false };
  const recursive = acceptWord(p, "RECURSIVE");
  const ctes: Cte[] = [];
  do {
    const start = peek(p).start;
    const name = expectName(p, "a CTE name");
    const columns = atPunct(p, "(") ? parseNameList(p) : null;
    expectWord(p, "AS");
    if (acceptWord(p, "NOT")) expectWord(p, "MATERIALIZED");
    else acceptWord(p, "MATERIALIZED");
    expectPunct(p, "(");
    const query = parseQuery(p);
    expectPunct(p, ")");
    ctes.push({ name, columns, query, range: rangeFrom(p, start) });
  } while (acceptPunct(p, ","));
  return { ctes, recursive };
}

export function parseNameList(p: Parser): readonly string[] {
  expectPunct(p, "(");
  const names = [expectName(p, "a column name")];
  while (acceptPunct(p, ",")) names.push(expectName(p, "a column name"));
  expectPunct(p, ")");
  return names;
}

export function parseLimit(p: Parser): {
  readonly limit: Expr | null;
  readonly offset: Expr | null;
} {
  if (acceptWord(p, "LIMIT")) {
    const first = acceptWord(p, "ALL") ? null : parseOr(p);
    if (acceptPunct(p, ",")) {
      // MySQL's `LIMIT offset, count`.
      const count = parseOr(p);
      return { limit: count, offset: first };
    }
    const offset = acceptWord(p, "OFFSET") ? parseOffsetValue(p) : null;
    return { limit: first, offset };
  }
  if (acceptWord(p, "OFFSET")) {
    const offset = parseOffsetValue(p);
    if (acceptWord(p, "FETCH")) return { limit: parseFetchCount(p), offset };
    const limit = acceptWord(p, "LIMIT") ? parseOr(p) : null;
    return { limit, offset };
  }
  if (acceptWord(p, "FETCH")) return { limit: parseFetchCount(p), offset: null };
  return { limit: null, offset: null };
}

/** `FETCH FIRST n ROWS ONLY`, after FETCH: the count, null when it is left out. */
function parseFetchCount(p: Parser) {
  if (!acceptWord(p, "FIRST") && !acceptWord(p, "NEXT")) fail(p, "Expected FIRST or NEXT");
  const limit = atWord(p, "ROW") || atWord(p, "ROWS") ? null : parseOr(p);
  if (!acceptWord(p, "ROWS") && !acceptWord(p, "ROW")) fail(p, "Expected ROWS");
  expectWord(p, "ONLY");
  return limit;
}

function parseOffsetValue(p: Parser) {
  const value = parseOr(p);
  if (!acceptWord(p, "ROWS")) acceptWord(p, "ROW");
  return value;
}

const SET_OPERATOR_OF: ReadonlyMap<string, "UNION" | "INTERSECT" | "EXCEPT"> = new Map([
  ["UNION", "UNION"],
  ["INTERSECT", "INTERSECT"],
] as const);

export function parseSetOperation(p: Parser): QueryBody {
  const start = peek(p).start;
  const left = parseQueryTerm(p);
  const token = peek(p);
  if (token.kind !== "word" || !SET_OPERATORS.has(token.text)) return left;
  advance(p);
  const all = acceptWord(p, "ALL");
  if (!all) acceptWord(p, "DISTINCT");
  const op = SET_OPERATOR_OF.get(token.text) ?? "EXCEPT";
  const right = parseSetOperation(p);
  return { type: "setop", op, all, left, right, range: rangeFrom(p, start) };
}

function parseQueryTerm(p: Parser): QueryBody {
  const start = peek(p).start;
  if (atPunct(p, "(")) {
    advance(p);
    const body = parseSetOperation(p);
    expectPunct(p, ")");
    return body;
  }
  if (atWord(p, "VALUES")) {
    advance(p);
    const rows: (readonly Expr[])[] = [];
    do {
      expectPunct(p, "(");
      rows.push(parseExprList(p));
      expectPunct(p, ")");
    } while (acceptPunct(p, ","));
    return { type: "values", rows, range: rangeFrom(p, start) };
  }
  return parseSelectCore(p);
}

function parseSelectCore(p: Parser): SelectCore {
  const start = peek(p).start;
  expectWord(p, "SELECT");
  const distinct = acceptWord(p, "DISTINCT");
  if (!distinct) acceptWord(p, "ALL");
  if (distinct && acceptWord(p, "ON")) {
    expectPunct(p, "(");
    parseExprList(p);
    expectPunct(p, ")");
  }
  const columns = parseSelectItems(p);
  const from = acceptWord(p, "FROM") ? parseFromList(p) : [];
  const where = acceptWord(p, "WHERE") ? parseOr(p) : null;
  const groupBy = acceptWords(p, "GROUP", "BY") ? parseGroupBy(p) : [];
  const having = acceptWord(p, "HAVING") ? parseOr(p) : null;
  if (acceptWord(p, "WINDOW")) {
    do {
      expectName(p, "a window name");
      expectWord(p, "AS");
      parseWindow(p);
    } while (acceptPunct(p, ","));
  }
  return {
    type: "select",
    distinct,
    columns,
    from,
    where,
    groupBy,
    having,
    range: rangeFrom(p, start),
  };
}

function parseGroupBy(p: Parser): Expr[] {
  if (acceptWord(p, "ALL")) return [];
  const items: Expr[] = [];
  do {
    if (atWord(p, "ROLLUP") || atWord(p, "CUBE") || atWords(p, "GROUPING", "SETS")) {
      const start = peek(p).start;
      while (!atPunct(p, "(")) advance(p);
      advance(p);
      items.push(...parseExprList(p));
      expectPunct(p, ")");
      if (items.length === 0) {
        items.push({
          type: "raw",
          text: p.text.slice(start, previousEnd(p)),
          range: rangeFrom(p, start),
        });
      }
    } else {
      items.push(parseOr(p));
    }
  } while (acceptPunct(p, ","));
  if (acceptWord(p, "WITH")) expectWord(p, "ROLLUP");
  return items;
}

function atWords(p: Parser, ...words: readonly string[]) {
  return words.every((word, index) => atWord(p, word, index));
}

export function parseSelectItems(p: Parser): SelectItem[] {
  const items: SelectItem[] = [];
  do {
    const start = peek(p).start;
    const expr = parseOr(p);
    const alias = expr.type === "star" ? null : parseAlias(p);
    items.push({ expr, alias, range: rangeFrom(p, start) });
  } while (acceptPunct(p, ","));
  return items;
}

export function parseFromList(p: Parser): FromItem[] {
  const items = [parseJoins(p)];
  while (acceptPunct(p, ",")) items.push(parseJoins(p));
  return items;
}

function parseJoins(p: Parser): FromItem {
  const start = peek(p).start;
  const first = parseFromItem(p);
  return parseJoinTail(p, start, first);
}

function parseJoinTail(p: Parser, start: number, left: FromItem): FromItem {
  const token = peek(p);
  if (token.kind !== "word" || !JOIN_WORDS.has(token.text)) return left;
  const natural = acceptWord(p, "NATURAL");
  const joinType = parseJoinType(p);
  const right = parseFromItem(p);
  const on = acceptWord(p, "ON") ? parseOr(p) : null;
  const using = on === null && acceptWord(p, "USING") ? parseNameList(p) : null;
  return parseJoinTail(p, start, {
    type: "join",
    joinType,
    natural,
    left,
    right,
    on,
    using,
    range: rangeFrom(p, start),
  });
}

const JOIN_TYPE_OF: ReadonlyMap<string, JoinType> = new Map([
  ["LEFT", "LEFT"],
  ["RIGHT", "RIGHT"],
  ["FULL", "FULL"],
  ["CROSS", "CROSS"],
] as const);

function parseJoinType(p: Parser): JoinType {
  if (acceptWord(p, "JOIN")) return "INNER";
  const word = advance(p);
  const type = JOIN_TYPE_OF.get(word.text) ?? "INNER";
  if (
    word.text !== "INNER" &&
    word.text !== "CROSS" &&
    word.text !== "LEFT" &&
    word.text !== "RIGHT" &&
    word.text !== "FULL"
  ) {
    fail(p, "Expected JOIN");
  }
  acceptWord(p, "OUTER");
  expectWord(p, "JOIN");
  return type;
}

function parseFromItem(p: Parser): FromItem {
  const start = peek(p).start;
  const lateral = acceptWord(p, "LATERAL");
  if (atPunct(p, "(")) {
    if (atQueryStartAt(p, 1)) {
      advance(p);
      const query = parseQuery(p);
      expectPunct(p, ")");
      const alias = parseAlias(p);
      if (alias !== null && atPunct(p, "(")) parseNameList(p);
      return { type: "subquery", query, alias, lateral, range: rangeFrom(p, start) };
    }
    advance(p);
    const inner = parseJoins(p);
    expectPunct(p, ")");
    return inner;
  }
  if (atWord(p, "ONLY")) advance(p);
  const first = peek(p);
  if (!isNameToken(first)) fail(p, "Expected a table name");
  if (atPunct(p, "(", 1) || (atPunct(p, ".", 1) && atPunct(p, "(", 3))) {
    const call = parseNameExpr(p);
    const alias = parseAlias(p);
    if (alias !== null && atPunct(p, "(")) parseNameList(p);
    return { type: "function", call, alias, range: rangeFrom(p, start) };
  }
  const table = parseTableName(p);
  const alias = parseAlias(p);
  if (alias !== null && atPunct(p, "(")) parseNameList(p);
  return { type: "table", table, alias, range: rangeFrom(p, start) };
}

export function parseTableName(p: Parser): TableName {
  const start = peek(p).start;
  const parts = [expectName(p, "a table name")];
  while (atPunct(p, ".")) {
    advance(p);
    parts.push(expectName(p, "a table name"));
  }
  const name = parts.at(-1) ?? "";
  const schema = parts.length > 1 ? parts.slice(0, -1).join(".") : null;
  return { schema, name, range: rangeFrom(p, start) };
}

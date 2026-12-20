import { describe, expect, test } from "vite-plus/test";

import {
  placeholderOf,
  rowSummary,
  runStatus,
  shownStatements,
  sqlStatus,
  tableOf,
  touchedHighlight,
} from "./run.js";
import type { SqlPreview } from "./run.js";

describe("tableOf", () => {
  test("makes a row of each object, a nested value its JSON, and keeps every column seen", () => {
    expect(
      tableOf([
        { id: 1, author: { name: "a" } },
        { id: 2, title: null },
      ]),
    ).toStrictEqual({
      columns: ["id", "author", "title"],
      rows: [
        { id: 1, author: '{"name":"a"}', title: null },
        { id: 2, author: null, title: null },
      ],
    });
  });

  test("makes one row of one object, and no table of a count, a list of numbers or nothing", () => {
    expect([
      tableOf({ count: 3 })?.rows,
      tableOf(3),
      tableOf([1, 2]),
      tableOf([]),
      tableOf(null),
    ]).toStrictEqual([[{ count: 3 }], null, null, null, null]);
  });
});

describe("the words for a run", () => {
  const statement = { sql: "SELECT 1", params: [], durationMs: 2 };

  test("says when only the first rows came back", () => {
    expect([
      rowSummary({ result: [{}, {}], rowCount: 500 }),
      rowSummary({ result: [{}], rowCount: 1 }),
      rowSummary({ result: 3, rowCount: null }),
    ]).toStrictEqual(["first 2 of 500 rows", "1 row", "one value"]);
  });

  test("reports a run, and a preview while it is current", () => {
    expect(
      runStatus(false, { result: [], rowCount: 0, durationMs: 4, statements: [statement] }),
    ).toBe("0 rows · 4 ms · 1 statement");
    expect([runStatus(true, null), runStatus(false, null)]).toStrictEqual(["Running…", ""]);
    const data = { statements: [statement, statement], durationMs: 3 };
    expect([
      sqlStatus({ updating: false, stale: false }, data),
      sqlStatus({ updating: true, stale: false }, data),
      sqlStatus({ updating: false, stale: true }, data),
    ]).toStrictEqual(["2 statements · 3 ms", "Updating…", ""]);
  });

  test("keeps an earlier text’s statements in view under the note, and none when reading failed", () => {
    const data = { statements: [statement], durationMs: 1 };
    const base: SqlPreview = { data, error: null, note: null, stale: false, updating: false };
    expect([
      shownStatements(base),
      shownStatements({ ...base, note: "A write runs only on Run" }),
      shownStatements({ ...base, note: "Fix the problem first", stale: true }),
      shownStatements({ ...base, error: "down" }),
    ]).toStrictEqual([data, null, data, null]);
  });

  test("writes a placeholder as the dialect does", () => {
    expect([
      placeholderOf("postgresql", 0),
      placeholderOf("sqlite", 1),
      placeholderOf(null, 2),
    ]).toStrictEqual(["$1", "?2", "?3"]);
  });
});

describe("touchedHighlight", () => {
  const models = [
    {
      name: "User",
      dbName: "users",
      fields: [{ name: "createdAt", dbName: "created_at" }, { name: "email" }],
    },
    { name: "Post", dbName: null, fields: [{ name: "title" }] },
  ];

  test("names what a call touches as the diagram does: tables and columns, lowercased", () => {
    expect(
      touchedHighlight(
        [
          { model: "User", fields: ["createdAt", "email"] },
          { model: "Post", fields: [] },
        ],
        models,
      ),
    ).toStrictEqual(
      new Map([
        ["users", new Set(["created_at", "email"])],
        ["post", new Set()],
      ]),
    );
  });

  test("leaves every model lit when the call touches none the schema has", () => {
    expect([
      touchedHighlight([], models),
      touchedHighlight([{ model: "Gone", fields: [] }], models),
    ]).toStrictEqual([null, null]);
  });
});

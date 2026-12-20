import { describe, expect, test } from "vite-plus/test";

import type { SqlPreview } from "@/types.js";

import { placeholderOf, rowSummary, runStatus, shownStatements, sqlStatus } from "./run-status.js";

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

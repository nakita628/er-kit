import { describe, expect, test } from "vite-plus/test";

import { filterRows } from "./filter-rows.js";

describe("filterRows", () => {
  const rows = [
    { id: 1, email: "alice@example.com" },
    { id: 2, email: "bob@example.com" },
    { id: 3, email: null },
  ];

  test("keeps the rows any named column of which reads the query", () => {
    expect(filterRows(rows, ["email"], "ALICE")).toStrictEqual([rows[0]]);
  });

  test("finds NULL by the word the table shows for it", () => {
    expect(filterRows(rows, ["email"], "null")).toStrictEqual([rows[2]]);
  });

  test("keeps every row for an empty query", () => {
    expect(filterRows(rows, ["email"], "  ")).toBe(rows);
  });
});

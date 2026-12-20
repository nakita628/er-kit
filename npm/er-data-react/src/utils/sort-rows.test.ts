import { describe, expect, test } from "vite-plus/test";

import { compareCells, sortRows } from "./sort-rows.js";

describe("compareCells", () => {
  test("orders numbers by value, text naturally, and NULL last", () => {
    expect([10, null, 2, "a10", "a2"].toSorted((a, b) => compareCells(a, b))).toStrictEqual([
      2,
      10,
      "a2",
      "a10",
      null,
    ]);
  });
});

describe("sortRows", () => {
  const rows = [{ n: 2 }, { n: null }, { n: 10 }, { n: 1 }];

  test("sorts either way, NULL last both times", () => {
    expect([
      sortRows(rows, { column: "n", direction: "ascending" }).map((row) => row["n"]),
      sortRows(rows, { column: "n", direction: "descending" }).map((row) => row["n"]),
    ]).toStrictEqual([
      [1, 2, 10, null],
      [10, 2, 1, null],
    ]);
  });

  test("leaves the rows as they came without a sort", () => {
    expect(sortRows(rows, null)).toBe(rows);
  });
});

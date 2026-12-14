import { describe, expect, test } from "vite-plus/test";

import {
  compareCells,
  displayCell,
  editableText,
  filterRows,
  keyLabel,
  keyOf,
  rowId,
  sortRows,
  toCsv,
  toJson,
  toTsv,
} from "./rows.js";

describe("displayCell and editableText", () => {
  test("reads NULL, booleans and scalars", () => {
    expect([null, true, false, 3, "a"].map((value) => displayCell(value))).toStrictEqual([
      "NULL",
      "true",
      "false",
      "3",
      "a",
    ]);
  });

  test("starts an editor empty on NULL", () => {
    expect([editableText(null), editableText(false), editableText(7)]).toStrictEqual([
      "",
      "false",
      "7",
    ]);
  });
});

describe("keyOf, rowId and keyLabel", () => {
  const row = { id: 3, email: "a@b.c", name: null };

  test("takes the key columns, absent ones as null", () => {
    expect(keyOf(row, ["id", "missing"])).toStrictEqual({ id: 3, missing: null });
  });

  test("names a row by the columns it is keyed on", () => {
    expect([rowId(row, ["id"]), keyLabel(row, ["id", "email"])]).toStrictEqual([
      '{"id":3}',
      "id = 3, email = a@b.c",
    ]);
  });
});

describe("toCsv, toTsv and toJson", () => {
  const rows = [
    { id: 1, note: 'a, "b"\nc', flag: true },
    { id: 2, note: null, flag: false },
  ];

  test("quotes CSV fields that need it, and writes NULL empty", () => {
    expect(toCsv(["id", "note"], rows)).toBe('id,note\n1,"a, ""b""\nc"\n2,');
  });

  test("flattens tabs and newlines so a paste keeps its shape", () => {
    expect(toTsv(["id", "note"], [{ id: 1, note: "a\tb\nc" }])).toBe("id\tnote\n1\ta b c");
  });

  test("writes the named columns only, absent cells as null", () => {
    expect(JSON.parse(toJson(["id", "missing"], rows))).toStrictEqual([
      { id: 1, missing: null },
      { id: 2, missing: null },
    ]);
  });
});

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

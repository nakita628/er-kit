import { describe, expect, test } from "vite-plus/test";

import { formatType, rowNoteOf, tsUnion, typesSnippet } from "./inferred-types.js";

describe("tsUnion", () => {
  test("adds | null where the value may be NULL, and never to null or unknown", () => {
    expect([
      tsUnion({ tsType: "string", nullable: true }),
      tsUnion({ tsType: "string", nullable: false }),
      tsUnion({ tsType: "unknown", nullable: true }),
      tsUnion({ tsType: "null", nullable: true }),
    ]).toStrictEqual(["string | null", "string", "unknown", "null"]);
  });
});

describe("formatType", () => {
  test("lays an object type out one property per line", () => {
    expect(formatType("{ id: number; name: string | null }")).toBe(
      "{\n  id: number\n  name: string | null\n}",
    );
  });

  test("leaves a tuple and an empty object as they read", () => {
    expect([formatType("[number, string]"), formatType("{  }")]).toStrictEqual([
      "[number, string]",
      "{}",
    ]);
  });
});

describe("rowNoteOf", () => {
  test("says what Row is for a read, a write without RETURNING, and one with it", () => {
    expect([
      rowNoteOf({ kind: "select", columns: [] }).startsWith("Row is what a driver"),
      rowNoteOf({ kind: "insert", columns: [] }).includes("Row is never"),
      rowNoteOf({ kind: "update", columns: [1] }).includes("RETURNING hands back"),
    ]).toStrictEqual([true, true, true]);
  });
});

describe("typesSnippet", () => {
  test("writes Row and Params as a block to paste", () => {
    expect(typesSnippet({ rowType: "{ id: number }", paramsType: "[]" })).toBe(
      "type Row = {\n  id: number\n}\n\ntype Params = []",
    );
  });
});

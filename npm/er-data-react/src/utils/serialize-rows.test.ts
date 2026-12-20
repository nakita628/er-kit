import { describe, expect, test } from "vite-plus/test";

import { toCsv, toJson, toTsv } from "./serialize-rows.js";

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

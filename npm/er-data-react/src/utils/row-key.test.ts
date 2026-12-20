import { describe, expect, test } from "vite-plus/test";

import { keyLabel, keyOf, rowId } from "./row-key.js";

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

import { describe, expect, test } from "vite-plus/test";

import { formatHidden, hiddenOf, parseHidden } from "./hidden-columns.js";

describe("the hidden columns", () => {
  test("come back from storage as they were kept", () => {
    expect([...parseHidden(formatHidden(new Set(["email", "role"])))]).toStrictEqual([
      "email",
      "role",
    ]);
  });

  test("are none when nothing, or something else, was kept", () => {
    expect(
      [null, "", "folded", '{"email":true}', "[1,null]"].map((text) => parseHidden(text).size),
    ).toStrictEqual([0, 0, 0, 0, 0]);
  });

  test("leave out a column the table no longer has", () => {
    expect([...hiddenOf(["id", "email"], ["email", "nickname"])]).toStrictEqual(["email"]);
  });

  test("do not hide every column of the table", () => {
    expect([...hiddenOf(["id", "email"], ["id", "email"])]).toStrictEqual([]);
  });
});

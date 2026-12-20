import { describe, expect, test } from "vite-plus/test";

import { displayCell, editableText } from "./cell-text.js";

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

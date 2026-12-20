import { describe, expect, test } from "vite-plus/test";

import type { DataField } from "../../types.js";
import { planCell, planForm } from "./editing.js";

const ID: DataField = {
  name: "id",
  input: "integer",
  isRequired: true,
  isId: true,
  isGenerated: true,
};
const EMAIL: DataField = { name: "email", input: "text", isRequired: true, isId: false };
const SCORE: DataField = { name: "score", input: "number", isRequired: false, isId: false };
const FIELDS: readonly DataField[] = [ID, EMAIL, SCORE];
const ROW = { id: 7, email: "a@b.c", score: 2.5 };

describe("planCell", () => {
  test("updates the one column, keyed by the row’s key", () => {
    expect(planCell(SCORE, ROW, ["id"], "3", null)).toStrictEqual({
      kind: "update",
      key: { id: 7 },
      values: { score: 3 },
    });
  });

  test("closes without sending when nothing changed", () => {
    expect(planCell(EMAIL, ROW, ["id"], "a@b.c", null)).toStrictEqual({
      kind: "close",
    });
  });

  test("stays open on a value it can see is wrong", () => {
    expect(planCell(SCORE, ROW, ["id"], "abc", "A number")).toStrictEqual({
      kind: "invalid",
    });
  });
});

describe("planForm", () => {
  test("inserts a new row, leaving the generated key to the database", () => {
    expect(planForm(FIELDS, ["id"], null, { id: "", email: "x@y.z", score: "" })).toStrictEqual({
      kind: "insert",
      values: { email: "x@y.z", score: null },
    });
  });

  test("updates an edited row in the columns that changed", () => {
    expect(
      planForm(FIELDS, ["id"], ROW, { id: "7", email: "new@b.c", score: "2.5" }),
    ).toStrictEqual({
      kind: "update",
      key: { id: 7 },
      values: { email: "new@b.c" },
    });
  });

  test("closes an edited row with nothing changed, and refuses a draft with an error", () => {
    expect([
      planForm(FIELDS, ["id"], ROW, { id: "7", email: "a@b.c", score: "2.5" }),
      planForm(FIELDS, ["id"], null, { id: "", email: "", score: "" }),
    ]).toStrictEqual([{ kind: "close" }, { kind: "invalid" }]);
  });
});

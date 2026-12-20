import { describe, expect, test } from "vite-plus/test";

import type { DataField } from "@/types.js";

import { draftErrors, draftOf, insertValues, updateValues } from "./draft.js";

function field(name: string, input: DataField["input"], extra: Partial<DataField> = {}): DataField {
  return { name, input, isRequired: true, isId: false, ...extra };
}

const FIELDS: readonly DataField[] = [
  field("id", "integer", { isId: true, isGenerated: true }),
  field("email", "text"),
  field("name", "text", { isRequired: false }),
  field("score", "number", { isRequired: false }),
  field("active", "boolean"),
  field("role", "enum", { options: ["ADMIN", "MEMBER"] }),
];

describe("draftErrors", () => {
  test("collects what is wrong with every column", () => {
    expect(
      draftErrors(FIELDS, { ...draftOf(FIELDS, null), active: "yes", role: "ADMIN" }),
    ).toStrictEqual({
      email: "Required",
      active: "true or false",
    });
  });
});

describe("draftOf", () => {
  test("starts from the row’s cells, NULL as empty, or from nothing for a new row", () => {
    const row = { id: 1, email: "a@b.c", name: null, score: 2.5, active: true, role: "ADMIN" };
    expect([draftOf(FIELDS, row), draftOf(FIELDS, null)["email"]]).toStrictEqual([
      { id: "1", email: "a@b.c", name: "", score: "2.5", active: "true", role: "ADMIN" },
      "",
    ]);
  });
});

describe("insertValues", () => {
  test("leaves a generated column out when it is left empty", () => {
    expect(
      insertValues(FIELDS, {
        id: "",
        email: "a@b.c",
        name: "",
        score: "",
        active: "true",
        role: "MEMBER",
      }),
    ).toStrictEqual({ email: "a@b.c", name: null, score: null, active: true, role: "MEMBER" });
  });
});

describe("updateValues", () => {
  test("sends only the columns that changed", () => {
    const row = { id: 1, email: "a@b.c", name: null, score: 2.5, active: true, role: "ADMIN" };
    expect(
      updateValues(FIELDS, row, { ...draftOf(FIELDS, row), name: "Ann", active: "false" }),
    ).toStrictEqual({
      name: "Ann",
      active: false,
    });
  });
});

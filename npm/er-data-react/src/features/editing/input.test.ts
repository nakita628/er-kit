import { describe, expect, test } from "vite-plus/test";

import type { DataField } from "../../types.js";
import {
  draftErrors,
  draftOf,
  inputError,
  insertValues,
  parseInput,
  updateValues,
} from "./input.js";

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

describe("parseInput", () => {
  test("reads numbers, whole numbers and booleans, and keeps text as typed", () => {
    expect([
      parseInput(field("n", "integer"), "42"),
      parseInput(field("n", "number"), "2.5"),
      parseInput(field("b", "boolean"), "1"),
      parseInput(field("b", "boolean"), "false"),
      parseInput(field("t", "text"), "42"),
    ]).toStrictEqual([42, 2.5, true, false, "42"]);
  });

  test("reads empty and NULL as NULL where the column allows it, and only there", () => {
    expect([
      parseInput(field("t", "text", { isRequired: false }), ""),
      parseInput(field("t", "text", { isRequired: false }), "NULL"),
      parseInput(field("t", "text"), ""),
    ]).toStrictEqual([null, null, ""]);
  });

  test("sends a number that does not read as one as the text it is, for the server to refuse", () => {
    expect(parseInput(field("n", "integer"), "4.2")).toBe("4.2");
  });
});

describe("inputError", () => {
  test.each([
    ["integer", "4.2", "A whole number"],
    ["number", "abc", "A number"],
    ["boolean", "yes", "true or false"],
  ] as const)("says what a %s column wants: %s", (input, text, error) => {
    expect(inputError(field("x", input), text)).toBe(error);
  });

  test("names the values an enum takes", () => {
    expect(inputError(FIELDS[5] ?? field("x", "enum"), "OWNER")).toBe("One of ADMIN, MEMBER");
  });

  test("asks for a required column, but not for one the database fills in", () => {
    expect([
      inputError(field("e", "text"), ""),
      inputError(FIELDS[0] ?? field("x", "text"), ""),
    ]).toStrictEqual(["Required", null]);
  });
});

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

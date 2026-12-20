import { describe, expect, test } from "vite-plus/test";

import type { StudioField } from "@/types.js";

import { filterFields } from "./filter-fields.js";

function field(name: string, extra: Partial<StudioField> = {}): StudioField {
  return {
    name,
    kind: "scalar",
    type: "String",
    isList: false,
    isRequired: true,
    isId: false,
    isForeignKey: false,
    documentation: null,
    attributes: [],
    ...extra,
  };
}

describe("filterFields", () => {
  const fields = [
    field("id", { type: "Int", attributes: ["@id"] }),
    field("email", { documentation: "Where receipts go" }),
    field("role", { type: "Role", kind: "enum" }),
  ];

  test("keeps the fields whose name, type, attribute or documentation has the search", () => {
    expect(
      ["", "ID", "role", "receipts", "nothing"].map((query) =>
        filterFields(fields, query).map((each) => each.name),
      ),
    ).toStrictEqual([["id", "email", "role"], ["id"], ["role"], ["email"], []]);
  });
});

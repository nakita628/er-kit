import { describe, expect, test } from "vite-plus/test";

import { filterFields, relationsOf } from "./fields.js";
import type { StudioField } from "./fields.js";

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

describe("relationsOf", () => {
  test("reads each relation from the model’s side, either end", () => {
    const relations = [
      {
        id: "r1",
        origin: "inferred" as const,
        onDelete: "Cascade",
        from: { model: "Post", field: "author", cardinality: "many" as const },
        to: { model: "User", field: "posts", cardinality: "one" as const },
      },
      {
        id: "r2",
        origin: "implicit-many-to-many" as const,
        onDelete: null,
        from: { model: "Tag", field: "posts", cardinality: "zero-many" as const },
        to: { model: "Post", field: "tags", cardinality: "zero-many" as const },
      },
    ];
    expect(relationsOf("Post", relations)).toStrictEqual([
      {
        id: "r1",
        field: "author",
        cardinality: "many",
        other: { model: "User", field: "posts", cardinality: "one" },
        onDelete: "Cascade",
        manyToMany: false,
      },
      {
        id: "r2",
        field: "tags",
        cardinality: "zero-many",
        other: { model: "Tag", field: "posts", cardinality: "zero-many" },
        onDelete: null,
        manyToMany: true,
      },
    ]);
    expect(relationsOf("Comment", relations)).toStrictEqual([]);
  });
});

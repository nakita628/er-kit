import { javascript } from "@codemirror/lang-javascript";
import { describe, expect, test } from "vite-plus/test";

import { filterFields, relationsOf } from "./fields.js";
import type { StudioField } from "./fields.js";
import { highlight } from "./highlight.js";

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

describe("highlight", () => {
  const parser = javascript({ typescript: true }).language.parser;

  test("colours each token in the palette, the text unchanged", () => {
    const tokens = highlight("const n = 1 // one", parser);
    expect([
      tokens.map((token) => token.text).join(""),
      tokens.find((token) => token.text === "const")?.className,
      tokens.find((token) => token.text === "1")?.className,
    ]).toStrictEqual(["const n = 1 // one", "text-(--erk-tok-keyword)", "text-(--erk-tok-number)"]);
  });
});

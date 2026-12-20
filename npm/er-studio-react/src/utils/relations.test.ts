import { describe, expect, test } from "vite-plus/test";

import { relationsOf } from "./relations.js";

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

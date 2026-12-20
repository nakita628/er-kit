import { describe, expect, test } from "vite-plus/test";

import { touchedHighlight } from "./touched-highlight.js";

describe("touchedHighlight", () => {
  const models = [
    {
      name: "User",
      dbName: "users",
      fields: [{ name: "createdAt", dbName: "created_at" }, { name: "email" }],
    },
    { name: "Post", dbName: null, fields: [{ name: "title" }] },
  ];

  test("names what a call touches as the diagram does: tables and columns, lowercased", () => {
    expect(
      touchedHighlight(
        [
          { model: "User", fields: ["createdAt", "email"] },
          { model: "Post", fields: [] },
        ],
        models,
      ),
    ).toStrictEqual(
      new Map([
        ["users", new Set(["created_at", "email"])],
        ["post", new Set()],
      ]),
    );
  });

  test("leaves every model lit when the call touches none the schema has", () => {
    expect([
      touchedHighlight([], models),
      touchedHighlight([{ model: "Gone", fields: [] }], models),
    ]).toStrictEqual([null, null]);
  });
});

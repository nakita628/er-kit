import { describe, expect, test } from "vite-plus/test";

import type { EditorTable } from "@/types.js";

import { namespaceOf } from "./completion.js";

const USERS: EditorTable = {
  name: "users",
  detail: "User",
  columns: [
    { name: "id", detail: "Int" },
    { name: "email", detail: "String" },
  ],
};

describe("namespaceOf", () => {
  test("completes every table, and under it its columns with their types", () => {
    expect(namespaceOf([USERS])).toStrictEqual({
      users: {
        self: { label: "users", detail: "User", type: "class" },
        children: [
          { label: "id", detail: "Int", type: "property" },
          { label: "email", detail: "String", type: "property" },
        ],
      },
    });
  });
});

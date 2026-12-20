import { describe, expect, test } from "vite-plus/test";

import { tableOf } from "./result-table.js";

describe("tableOf", () => {
  test("makes a row of each object, a nested value its JSON, and keeps every column seen", () => {
    expect(
      tableOf([
        { id: 1, author: { name: "a" } },
        { id: 2, title: null },
      ]),
    ).toStrictEqual({
      columns: ["id", "author", "title"],
      rows: [
        { id: 1, author: '{"name":"a"}', title: null },
        { id: 2, author: null, title: null },
      ],
    });
  });

  test("makes one row of one object, and no table of a count, a list of numbers or nothing", () => {
    expect([
      tableOf({ count: 3 })?.rows,
      tableOf(3),
      tableOf([1, 2]),
      tableOf([]),
      tableOf(null),
    ]).toStrictEqual([[{ count: 3 }], null, null, null, null]);
  });
});

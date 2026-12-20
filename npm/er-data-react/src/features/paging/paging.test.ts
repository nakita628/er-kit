import { describe, expect, test } from "vite-plus/test";

import { pageOf } from "./paging.js";

describe("pageOf", () => {
  test("says where a page sits, and where the controls go from it", () => {
    expect(pageOf(250, 100, 100)).toStrictEqual({
      summary: "101–200 of 250 rows · page 2 / 3",
      hasPrevious: true,
      hasNext: true,
      previous: 0,
      next: 200,
      last: 200,
    });
  });

  test("leaves the page number out when there is one page", () => {
    expect(pageOf(3, 0, 100).summary).toBe("1–3 of 3 rows");
  });

  test("reads an empty table", () => {
    expect([pageOf(0, 0, 100).summary, pageOf(0, 0, 100).hasNext]).toStrictEqual([
      "0–0 of 0 rows",
      false,
    ]);
  });
});

import { describe, expect, test } from "vite-plus/test";

import { clamp } from "./text-range.js";

describe("clamp", () => {
  test("keeps a range inside the document, start before end", () => {
    expect([clamp({ start: -3, end: 99 }, 10), clamp({ start: 8, end: 2 }, 10)]).toStrictEqual([
      { start: 0, end: 10 },
      { start: 8, end: 8 },
    ]);
  });
});

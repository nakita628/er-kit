import { describe, expect, test } from "vite-plus/test";

import { matchRuns } from "./match.js";

describe("matchRuns", () => {
  test("splits the text around every case-insensitive hit", () => {
    expect(
      matchRuns("Alice and ALICE", "alice").map(({ text, matched }) => [text, matched]),
    ).toStrictEqual([
      ["Alice", true],
      [" and ", false],
      ["ALICE", true],
    ]);
  });

  test("leaves the text whole when there is nothing to mark", () => {
    expect([matchRuns("abc", ""), matchRuns("abc", "x")]).toStrictEqual([
      [{ start: 0, text: "abc", matched: false }],
      [{ start: 0, text: "abc", matched: false }],
    ]);
  });
});

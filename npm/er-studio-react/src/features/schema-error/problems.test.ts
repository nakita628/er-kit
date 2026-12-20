import { describe, expect, test } from "vite-plus/test";

import { errorCount, schemaProblems } from "./problems.js";

describe("schemaProblems", () => {
  const at = (line: number) => ({ start: { line, character: 0 }, end: { line, character: 4 } });

  test("counts the errors the server placed and sums up the first", () => {
    expect(
      schemaProblems({
        error: "engine output",
        diagnostics: [
          { path: "schema.prisma", range: at(2), message: "Unknown type", severity: "error" },
          { path: "schema.prisma", range: at(5), message: "Unused", severity: "warning" },
          { path: "schema.prisma", range: at(9), message: "Missing", severity: "error" },
        ],
      }),
    ).toStrictEqual({ count: 2, summary: "Unknown type (schema.prisma:3)" });
  });

  test("counts a failure placed nowhere once, by its first line", () => {
    expect(schemaProblems({ error: "Could not read\nstack…", diagnostics: [] })).toStrictEqual({
      count: 1,
      summary: "Could not read",
    });
    expect([errorCount(1), errorCount(3)]).toStrictEqual(["1 error", "3 errors"]);
  });
});

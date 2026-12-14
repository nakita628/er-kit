import { describe, expect, test } from "vite-plus/test";

import { errorCount, schemaProblems } from "./problems.js";
import { clampRatio, parseRatio, ratioAfterKey, ratioAt, splitGrid } from "./split.js";
import { nextTheme, resolveTheme } from "./theme-choice.js";

describe("split", () => {
  test("reads a remembered ratio, and falls back on anything that is not one", () => {
    expect([
      parseRatio("0.3", 0.5),
      parseRatio("1.2", 0.5),
      parseRatio("x", 0.5),
      parseRatio(null, 0.5),
    ]).toStrictEqual([0.3, 0.5, 0.5, 0.5]);
  });

  test("keeps a ratio between its bounds", () => {
    expect([
      clampRatio(0.05, 0.15, 0.85),
      clampRatio(0.9, 0.15, 0.85),
      clampRatio(0.4, 0.15, 0.85),
    ]).toStrictEqual([0.15, 0.85, 0.4]);
  });

  test("moves along its own axis only, to the ends on Home and End", () => {
    const bounds = { min: 0.2, max: 0.8 };
    expect([
      ratioAfterKey("ArrowLeft", "row", 0.5, bounds),
      ratioAfterKey("ArrowDown", "column", 0.5, bounds),
      ratioAfterKey("ArrowDown", "row", 0.5, bounds),
      ratioAfterKey("Home", "row", 0.5, bounds),
      ratioAfterKey("End", "column", 0.5, bounds),
    ]).toStrictEqual([0.48, 0.52, null, 0.2, 0.8]);
  });

  test("reads the pointer in the container, and lays the grid out along the direction", () => {
    const box = { left: 100, top: 0, width: 400, height: 200 };
    expect([
      ratioAt({ clientX: 200, clientY: 150 }, box, "row"),
      ratioAt({ clientX: 200, clientY: 150 }, box, "column"),
    ]).toStrictEqual([0.25, 0.75]);
    expect(splitGrid("column", 0.25, 6)).toStrictEqual({
      gridTemplateColumns: "minmax(0, 1fr)",
      gridTemplateRows: "minmax(0, 0.25fr) 6px minmax(0, 0.75fr)",
    });
  });
});

describe("theme choice", () => {
  test("keeps what was chosen, else follows the system", () => {
    expect([
      resolveTheme("dark", false),
      resolveTheme("light", true),
      resolveTheme(null, true),
      resolveTheme("blue", false),
    ]).toStrictEqual(["dark", "light", "dark", "light"]);
    expect(nextTheme("dark")).toBe("light");
  });
});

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

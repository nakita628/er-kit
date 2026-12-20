import { describe, expect, test } from "vite-plus/test";

import { nextTheme, resolveTheme } from "./theme-choice.js";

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

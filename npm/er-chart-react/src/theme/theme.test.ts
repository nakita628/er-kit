import { describe, expect, test } from "vite-plus/test";

import { PALETTES, resolvePalette, themeVariables } from "./index.js";

describe("resolvePalette", () => {
  test("is the theme’s own when the host changes nothing", () => {
    expect(resolvePalette("dark")).toStrictEqual(PALETTES.dark);
  });

  test("takes the host’s colour where it gives one, and the theme’s everywhere else", () => {
    const palette = resolvePalette("light", { node: "#123456" });
    expect([palette.node, palette.canvas]).toStrictEqual(["#123456", PALETTES.light.canvas]);
  });
});

describe("themeVariables", () => {
  test.each(["light", "dark"] as const)("sets every colour of the %s palette", (theme) => {
    const variables = themeVariables(PALETTES[theme]);
    expect({
      canvas: variables["--erk-canvas"],
      lineStrong: variables["--erk-line-strong"],
      accentSoft: variables["--erk-accent-soft"],
      enumeration: variables["--erk-enum"],
    }).toStrictEqual({
      canvas: PALETTES[theme].canvas,
      lineStrong: PALETTES[theme].lineStrong,
      accentSoft: PALETTES[theme].accentSoft,
      enumeration: PALETTES[theme].enumeration,
    });
  });

  test("names one variable per colour, and the two font stacks", () => {
    expect(Object.keys(themeVariables(PALETTES.light))).toHaveLength(
      Object.keys(PALETTES.light).length + 2,
    );
  });
});

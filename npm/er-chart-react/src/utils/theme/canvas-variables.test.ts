import { describe, expect, test } from "vite-plus/test";

import { canvasVariables } from "./canvas-variables.js";
import { PALETTES, resolvePalette } from "./index.js";

describe("canvasVariables", () => {
  test("sets the theme's colours, and points React Flow's background at the canvas colour", () => {
    const variables = canvasVariables(PALETTES.dark);
    expect([variables["--erk-canvas"], variables["--xy-background-color"]]).toStrictEqual([
      PALETTES.dark.canvas,
      PALETTES.dark.canvas,
    ]);
  });

  test("paints the canvas with the host’s colour", () => {
    expect(canvasVariables(resolvePalette("light", { accent: "#ff0000" }))["--erk-accent"]).toBe(
      "#ff0000",
    );
  });
});

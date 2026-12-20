import { describe, expect, test } from "vite-plus/test";

import { sameViewport } from "./viewport.js";

describe("sameViewport", () => {
  const fitted = { x: 35, y: 205.2, zoom: 0.7 };

  test("holds for the view as it was fitted, give or take rounding", () => {
    expect(sameViewport(fitted, { x: 35.2, y: 205, zoom: 0.7002 })).toBe(true);
  });

  test.each([
    ["panned", { x: 135, y: 205.2, zoom: 0.7 }],
    ["zoomed", { x: 35, y: 205.2, zoom: 0.8 }],
  ])("breaks once the view is %s", (_move, view) => {
    expect(sameViewport(fitted, view)).toBe(false);
  });
});

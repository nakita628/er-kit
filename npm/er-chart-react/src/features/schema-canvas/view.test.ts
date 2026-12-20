import { describe, expect, test } from "vite-plus/test";

import { NARROW_WIDTH } from "../responsive/breakpoints.js";
import { offersSwitch, resolveView } from "./view.js";

describe("resolveView", () => {
  test("starts a narrow canvas on the list and a wide one on the diagram", () => {
    expect([resolveView("auto", null, 390), resolveView("auto", null, 1200)]).toStrictEqual([
      "list",
      "diagram",
    ]);
  });

  test("keeps to what the user switched to", () => {
    expect(resolveView("auto", "diagram", 390)).toBe("diagram");
  });

  test("keeps to what the host names, whatever the width or the user", () => {
    expect([resolveView("diagram", "list", 390), resolveView("list", null, 1200)]).toStrictEqual([
      "diagram",
      "list",
    ]);
  });

  test("shows nothing until the canvas is measured", () => {
    expect(resolveView("auto", null, null)).toBeNull();
  });

  test("counts 28rem as wide", () => {
    expect([
      resolveView("auto", null, NARROW_WIDTH - 1),
      resolveView("auto", null, NARROW_WIDTH),
    ]).toStrictEqual(["list", "diagram"]);
  });
});

describe("offersSwitch", () => {
  test("offers the switch on a narrow canvas the host left to the user", () => {
    expect([
      offersSwitch("auto", 390),
      offersSwitch("auto", 1200),
      offersSwitch("diagram", 390),
    ]).toStrictEqual([true, false, false]);
  });
});

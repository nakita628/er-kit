import { describe, expect, test } from "vite-plus/test";

import {
  isUnder,
  SHELL_NARROW_WIDTH,
  sidebarShown,
  SPLIT_STACK_WIDTH,
  splitDirection,
} from "./responsive.js";

describe("responsive", () => {
  test("takes what is not measured yet as wide", () => {
    expect([
      isUnder(null, SHELL_NARROW_WIDTH),
      isUnder(SHELL_NARROW_WIDTH - 1, SHELL_NARROW_WIDTH),
      isUnder(SHELL_NARROW_WIDTH, SHELL_NARROW_WIDTH),
    ]).toStrictEqual([false, true, false]);
  });

  test("stacks a row that is too narrow, and leaves a column and a wide row alone", () => {
    expect([
      splitDirection("row", 390, SPLIT_STACK_WIDTH),
      splitDirection("row", 900, SPLIT_STACK_WIDTH),
      splitDirection("row", null, SPLIT_STACK_WIDTH),
      splitDirection("column", 390, SPLIT_STACK_WIDTH),
      splitDirection("row", 390, 0),
    ]).toStrictEqual(["column", "row", "row", "column", "row"]);
  });

  test("shows a drawer only when it is open, and a sidebar unless it is folded away", () => {
    expect([
      sidebarShown({ narrow: true, drawerOpen: false, collapsed: false }),
      sidebarShown({ narrow: true, drawerOpen: true, collapsed: true }),
      sidebarShown({ narrow: false, drawerOpen: true, collapsed: true }),
      sidebarShown({ narrow: false, drawerOpen: false, collapsed: false }),
    ]).toStrictEqual([false, true, false, true]);
  });
});

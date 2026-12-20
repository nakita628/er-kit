// When a part of the screen is too narrow for what it shows side by side. Each part answers to its
// own width, not the window's: a studio in a side panel of a wide window is narrow too. Pure.
import type { Direction } from "../split/split.js";

/** Below this width (48rem) there is no room for a sidebar beside the page: it becomes a drawer. */
export const SHELL_NARROW_WIDTH = 768;

/** Below this width (40rem) two panes side by side are stacked, the second under the first. */
export const SPLIT_STACK_WIDTH = 640;

/** Whether a measured width is under a limit; an element not measured yet is taken as wide. */
export function isUnder(width: number | null, limit: number): boolean {
  return width !== null && width < limit;
}

/** The direction two panes are laid out in: a row too narrow to stand side by side is a column. */
export function splitDirection(
  direction: Direction,
  width: number | null,
  stackBelow: number,
): Direction {
  return direction === "row" && isUnder(width, stackBelow) ? "column" : direction;
}

/** Whether the sidebar shows: on a narrow shell when its drawer is open, otherwise unless folded away. */
export function sidebarShown(state: {
  readonly narrow: boolean;
  readonly drawerOpen: boolean;
  readonly collapsed: boolean;
}): boolean {
  return state.narrow ? state.drawerOpen : !state.collapsed;
}

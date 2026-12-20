// How two panes share their room: a ratio of the first, kept between a floor and a ceiling. Pure.

export type Direction = "row" | "column";

/** How far one arrow key moves the handle. */
const KEY_STEP = 0.02;

export function clampRatio(ratio: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, ratio));
}

/** A remembered ratio, or the fallback when nothing (or nothing sensible) was remembered. */
export function parseRatio(stored: string | null, fallback: number): number {
  const ratio = Number(stored);
  return stored !== null && Number.isFinite(ratio) && ratio > 0 && ratio < 1 ? ratio : fallback;
}

/** The ratio a key moves the handle to: arrows a step, Home and End to the ends; null for any other key. */
export function ratioAfterKey(
  key: string,
  direction: Direction,
  ratio: number,
  bounds: { readonly min: number; readonly max: number },
): number | null {
  const smaller = direction === "row" ? "ArrowLeft" : "ArrowUp";
  const larger = direction === "row" ? "ArrowRight" : "ArrowDown";
  if (key === smaller) return ratio - KEY_STEP;
  if (key === larger) return ratio + KEY_STEP;
  if (key === "Home") return bounds.min;
  return key === "End" ? bounds.max : null;
}

/** The ratio under the pointer, in the container's box. */
export function ratioAt(
  pointer: { readonly clientX: number; readonly clientY: number },
  box: {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
  },
  direction: Direction,
): number {
  return direction === "row"
    ? (pointer.clientX - box.left) / box.width
    : (pointer.clientY - box.top) / box.height;
}

/**
 * The grid that shares the room: the two panes and the handle between them along the direction,
 * one track as wide as the container across it — left to `auto`, a pane would keep the size its
 * content once had, and a wide table would spill into the next pane when this one shrinks.
 */
export function splitGrid(
  direction: Direction,
  ratio: number,
  handle: number,
): { readonly gridTemplateColumns: string; readonly gridTemplateRows: string } {
  const along = `minmax(0, ${ratio}fr) ${handle}px minmax(0, ${1 - ratio}fr)`;
  const across = "minmax(0, 1fr)";
  return direction === "row"
    ? { gridTemplateColumns: along, gridTemplateRows: across }
    : { gridTemplateColumns: across, gridTemplateRows: along };
}

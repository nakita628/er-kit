// Where the canvas looks, and whether it still looks where it was left. Pure.

/** Where the view looks and how near: React Flow's viewport. */
export type ViewportState = { readonly x: number; readonly y: number; readonly zoom: number };

/**
 * Whether two views are the same one, to well under a pixel: a view the canvas fitted and then left
 * alone, as against one moved since, by any means.
 */
export function sameViewport(a: ViewportState, b: ViewportState): boolean {
  return Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5 && Math.abs(a.zoom - b.zoom) < 1e-3;
}

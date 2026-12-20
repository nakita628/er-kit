// Which view the schema is shown in. Pure.
import type { SchemaView } from "../../types.js";
import { NARROW_WIDTH } from "../responsive/breakpoints.js";

/** The view the host asks for: one of the two, or `auto` to start from the canvas's width. */
export type ViewSetting = SchemaView | "auto";

/**
 * The view to show: the host's when it names one; otherwise the one the user switched to; and
 * failing that the list on a narrow canvas and the diagram on a wide one. Null until the canvas
 * has been measured, so a phone never flashes a diagram first.
 */
export function resolveView(
  setting: ViewSetting,
  chosen: SchemaView | null,
  width: number | null,
): SchemaView | null {
  if (setting !== "auto") return setting;
  if (chosen !== null) return chosen;
  if (width === null) return null;
  return width < NARROW_WIDTH ? "list" : "diagram";
}

/** Whether the user is offered the switch: only on a narrow canvas, and only when the host left it to them. */
export function offersSwitch(setting: ViewSetting, width: number | null): boolean {
  return setting === "auto" && width !== null && width < NARROW_WIDTH;
}

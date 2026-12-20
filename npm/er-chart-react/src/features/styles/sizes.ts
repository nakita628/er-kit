// The measures of a card as Tailwind classes. The layout (er-chart) sizes the cards from the
// same numbers to place them and route the wires, so a card drawn a pixel off is a wire that
// misses its row: sizes.test.ts holds every class to its constant. Written out whole, because
// Tailwind only generates the classes it can read in the source.
import type { DiagramField } from "../../schema.js";
import { fieldDetail } from "../engine/engine.js";

/** `NODE_WIDTH`. */
export const MODEL_CARD_WIDTH = "w-[340px]";
/** `ENUM_WIDTH`. */
export const ENUM_CARD_WIDTH = "w-[280px]";
/** `NODE_ROW_HEIGHT`: a field's name and type, and an enum value. */
export const ROW_HEIGHT = "h-[22px]";
/** `NODE_ROW_HEIGHT + NODE_DESCRIPTION_HEIGHT`: a row with a line of detail under the name. */
const DETAILED_ROW_HEIGHT = "h-[36px]";
/** `NODE_CONSTRAINT_HEIGHT`. */
export const CONSTRAINT_HEIGHT = "h-[20px]";
/**
 * Half of `NODE_ROW_HEIGHT`: where a row's handles sit, level with its name however tall the row.
 * Important, because React Flow centres a handle from an unlayered stylesheet.
 */
export const ROW_HANDLE_TOP = "top-[11px]!";

/** The height class of a field's row, as `fieldRowHeight` measures it. */
export function fieldRowClass(field: DiagramField): string {
  return fieldDetail(field) === "" ? ROW_HEIGHT : DETAILED_ROW_HEIGHT;
}

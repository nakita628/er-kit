// The canvas's colours: the palette's `--erk-*` properties (src/theme), and React Flow's own variables
// pointed at them, so its background, controls and minimap take the canvas's colours in either
// `colorMode` (its stylesheet paints from these, unlayered, where a utility class could not reach).
import { themeVariables } from "../theme/index.js";
import type { Palette } from "../theme/index.js";
import { reactFlowVariables } from "../ui/index.js";

export { resolvePalette } from "../theme/index.js";

/** Every colour of the palette as `--erk-*`, the font stacks, and React Flow's variables. */
export function canvasVariables(palette: Palette): Readonly<Record<string, string>> {
  return { ...themeVariables(palette), ...reactFlowVariables(palette) };
}

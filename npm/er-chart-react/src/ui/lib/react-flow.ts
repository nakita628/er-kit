// React Flow's own CSS variables, pointed at the palette: its background, controls, minimap and
// handles take the canvas's colours in either `colorMode`. React Flow's stylesheet paints from
// these, unlayered, where a utility class could not reach. Pure: names and colours, no React Flow.
import type { Palette } from "../../theme/index.js";

export function reactFlowVariables(palette: Palette): Readonly<Record<string, string>> {
  return {
    "--xy-background-color": palette.canvas,
    "--xy-minimap-background-color": palette.surface,
    "--xy-controls-box-shadow": "none",
    "--xy-controls-button-background-color": palette.surface,
    "--xy-controls-button-background-color-hover": palette.canvas,
    "--xy-controls-button-color": palette.ink,
    "--xy-controls-button-color-hover": palette.ink,
    "--xy-controls-button-border-color": palette.line,
    "--xy-handle-background-color": "transparent",
    "--xy-handle-border-color": "transparent",
  };
}

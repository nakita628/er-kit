// The palette as CSS custom properties, set on a component's root element: the components name
// them in their Tailwind classes (`bg-(--erk-surface)`), so a whole view takes its colours from
// one place, and a host's palette reaches every class at once.
import type { Palette } from "./palettes.js";

const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace";
const SANS =
  "ui-sans-serif, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/** `lineStrong` → `--erk-line-strong`; `enumeration` is the `enum` colour, as Studio names it. */
function variableName(key: string) {
  if (key === "enumeration") return "--erk-enum";
  return `--erk-${key.replaceAll(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`)}`;
}

/** Every colour of the palette as `--erk-*`, and the two font stacks. */
export function themeVariables(palette: Palette): Readonly<Record<string, string>> {
  return {
    ...Object.fromEntries(
      Object.entries(palette).map(([key, value]) => [variableName(key), value]),
    ),
    "--erk-font-mono": MONO,
    "--erk-font-sans": SANS,
  };
}

// The colours the canvas draws with, light and dark: the Studio palette of hekireki, djangoer and
// drizzler, value for value. The ER diagram's SVG export, its canvas and the data views all paint
// from this one table, so a download looks like the page it came from.

/** The two themes. */
export type Theme = "light" | "dark";

/** The colours of a theme. A host may change any of them; whatever paints from it agrees. */
export type Palette = {
  readonly canvas: string;
  readonly surface: string;
  readonly ink: string;
  readonly muted: string;
  readonly faint: string;
  /** A rule between rows. */
  readonly line: string;
  readonly lineStrong: string;
  readonly accent: string;
  /** The ring round what is selected, the ground of a search hit. */
  readonly accentSoft: string;
  /** A card's header, and its text. */
  readonly node: string;
  readonly nodeText: string;
  readonly edge: string;
  readonly dots: string;
  /** The marks of a primary key, a unique column and an enum. */
  readonly key: string;
  readonly unique: string;
  readonly enumeration: string;
  /** A second ground, under a panel or a block of code; links and matched text in the accent. */
  readonly surface2: string;
  readonly accentText: string;
  /** Errors and warnings: a diagnostic's underline, a refused value. */
  readonly danger: string;
  readonly warn: string;
  /** Code: keywords, strings, numbers and booleans, defined names. */
  readonly tokKeyword: string;
  readonly tokString: string;
  readonly tokNumber: string;
  readonly tokDefinition: string;
  /**
   * The five families of a SQL data-flow node, each strong (text, marks) and soft (a header's
   * ground): where rows come from, what reshapes them, what filters them, what comes out, and
   * what writes.
   */
  readonly kindSource: string;
  readonly kindSourceSoft: string;
  readonly kindShape: string;
  readonly kindShapeSoft: string;
  readonly kindFilter: string;
  readonly kindFilterSoft: string;
  readonly kindOutput: string;
  readonly kindOutputSoft: string;
  readonly kindWrite: string;
  readonly kindWriteSoft: string;
};

export const PALETTES: Readonly<Record<Theme, Palette>> = {
  light: {
    canvas: "#f7f8fb",
    surface: "#ffffff",
    ink: "#16181f",
    muted: "#6b7084",
    faint: "#9a9fb3",
    line: "#e4e6ee",
    lineStrong: "#cfd3e0",
    accent: "#4f46e5",
    accentSoft: "#eef0ff",
    node: "#1f2233",
    nodeText: "#f4f5fa",
    edge: "#9095ab",
    dots: "#d4d4dc",
    key: "#b45309",
    unique: "#0f766e",
    enumeration: "#7c3aed",
    surface2: "#fbfbfd",
    accentText: "#3f37c9",
    danger: "#c2410c",
    warn: "#b45309",
    tokKeyword: "#7c3aed",
    tokString: "#0f766e",
    tokNumber: "#b45309",
    tokDefinition: "#1d4ed8",
    kindSource: "#0f766e",
    kindSourceSoft: "#e6f6f3",
    kindShape: "#1d4ed8",
    kindShapeSoft: "#e8efff",
    kindFilter: "#b45309",
    kindFilterSoft: "#fff4e5",
    kindOutput: "#7c3aed",
    kindOutputSoft: "#f1eaff",
    kindWrite: "#c2410c",
    kindWriteSoft: "#fff1ea",
  },
  dark: {
    canvas: "#0f1117",
    surface: "#171a23",
    ink: "#e6e8ef",
    muted: "#9aa0b4",
    faint: "#6b7189",
    line: "#262b38",
    lineStrong: "#343a4a",
    accent: "#7c74ff",
    accentSoft: "#24264a",
    node: "#2a2f45",
    nodeText: "#f4f5fa",
    edge: "#6b7189",
    dots: "#2a2f3d",
    key: "#fbbf24",
    unique: "#5eead4",
    enumeration: "#c4b5fd",
    surface2: "#1c202b",
    accentText: "#a5a0ff",
    danger: "#fb923c",
    warn: "#fbbf24",
    tokKeyword: "#c4b5fd",
    tokString: "#5eead4",
    tokNumber: "#fcd34d",
    tokDefinition: "#93c5fd",
    kindSource: "#5eead4",
    kindSourceSoft: "#12302c",
    kindShape: "#93c5fd",
    kindShapeSoft: "#172445",
    kindFilter: "#fcd34d",
    kindFilterSoft: "#2e2611",
    kindOutput: "#c4b5fd",
    kindOutputSoft: "#26204a",
    kindWrite: "#fb923c",
    kindWriteSoft: "#3a2113",
  },
};

/** The theme's colours with the host's in place of any it changes. */
export function resolvePalette(theme: Theme, override: Partial<Palette> = {}): Palette {
  return { ...PALETTES[theme], ...override };
}

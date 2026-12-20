// The classes a card is drawn with, chosen from what it shows and how it stands. Pure, so the
// marks on a card are tested here rather than read off a rendered canvas.
import type { DiagramIndex, SchemaField } from "../../schema.js";
import type { ModelHighlight } from "../../types.js";

export const CARD =
  "overflow-visible rounded-lg border bg-(--erk-surface) font-(family-name:--erk-font-mono) text-(--erk-ink) shadow-sm transition-opacity";

/** Where wires meet a card, never something to drag a new wire from. */
export const HANDLE = "pointer-events-none!";
/** A row's handles, level with its name however tall the row (`HANDLE` and `ROW_HANDLE_TOP`). */
export const ROW_HANDLE = "pointer-events-none! top-[11px]!";

/** The frame of a card, and the ring it wears when selected. */
export function cardClass(selected: boolean): string {
  return selected
    ? "border-(--erk-accent) ring-[3px] ring-(--erk-accent-soft)"
    : "border-(--erk-line-strong)";
}

/**
 * The frame of a model card while a statement is drawn: framed in the accent when it takes part,
 * stepped back whole when it is left out. Selection wins over both.
 */
export function modelCardClass(selected: boolean, highlight: ModelHighlight | null): string {
  if (selected || highlight === null) return cardClass(selected);
  return highlight.dim ? `${cardClass(false)} opacity-35` : "border-(--erk-accent)";
}

/** A field's line: faint when the statement drawn leaves the column unread. */
export function fieldLineClass(read: boolean | null): string {
  const line = "flex h-[22px] items-center gap-1.5 text-[12.5px]";
  return read === false ? `${line} text-(--erk-faint)` : line;
}

/** A field's type, in the enum colour when the type is an enum. */
export function fieldTypeClass(kind: SchemaField["kind"]): string {
  return kind === "enum"
    ? "shrink-0 text-[11px] text-(--erk-enum)"
    : "shrink-0 text-[11px] text-(--erk-muted)";
}

// The chip a mark on a card sits in: `UK` beside a column, `unique` beside a block-level key.
const BADGE =
  "shrink-0 rounded-[3px] px-1 py-px font-(family-name:--erk-font-sans) text-[8.5px] leading-[11px] font-semibold uppercase";
const UNIQUE_TINT = "bg-(--erk-unique)/15 text-(--erk-unique)";
const MUTED_TINT = "bg-(--erk-muted)/15 text-(--erk-muted)";

/** The `UK` chip beside a unique column: the chip, tinted unique. */
export const UNIQUE_BADGE =
  "shrink-0 rounded-[3px] px-1 py-px font-(family-name:--erk-font-sans) text-[8.5px] leading-[11px] font-semibold uppercase bg-(--erk-unique)/15 text-(--erk-unique)";

// What a block-level key or index is called on a card, and the colour it is tinted with; the
// export draws the same chips.
const CONSTRAINTS = {
  id: { label: "key", tint: "bg-(--erk-key)/15 text-(--erk-key)" },
  unique: { label: "unique", tint: UNIQUE_TINT },
  normal: { label: "index", tint: MUTED_TINT },
  fulltext: { label: "fulltext", tint: MUTED_TINT },
} as const satisfies Record<DiagramIndex["type"], { label: string; tint: string }>;

/** The chip a block-level key or index is named in. */
export function constraintBadge(type: DiagramIndex["type"]): {
  readonly label: string;
  readonly className: string;
} {
  const { label, tint } = CONSTRAINTS[type];
  return { label, className: `${BADGE} ${tint}` };
}

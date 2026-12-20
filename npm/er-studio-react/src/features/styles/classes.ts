// The classes the studio's parts share, written out whole so Tailwind finds them.

/** A small rounded chip: a mode, a tag, a type. */
export const PILL =
  "inline-flex items-center rounded-full border px-2 py-px font-(family-name:--erk-font-mono) text-[9.5px] whitespace-nowrap";

/** A page's title. */
export const PAGE_TITLE = "m-0 text-[22px] font-bold tracking-tight";

/** A section's small heading. */
export const HEADING = "mb-2 text-[11px] font-bold tracking-[0.08em] text-(--erk-faint) uppercase";

/** Code at the size the studios read it. */
export const CODE = "font-(family-name:--erk-font-mono) text-[12.5px]";

/** A header cell of the studios' plain tables. */
export const TH =
  "sticky top-0 border-b border-(--erk-line) bg-(--erk-surface2) px-3.5 py-2.5 text-left text-[12.5px] font-semibold whitespace-nowrap text-(--erk-muted)";

import { useState } from "react";
import type { ReactNode } from "react";

import { CommandPaletteView } from "../../components/ui/command-palette-view.js";
import type { PaletteEntry } from "../../components/ui/command-palette-view.js";
import { useChord } from "./use-chord.js";

/**
 * Jump to any page, model, enum or field by name: the way through a schema of sixty models that
 * does not depend on spotting the thing first. Opens on Meta/Control + `shortcut` (`k`) from every
 * page; mount it once, in the shell. Whether it is open is the host's (a sidebar button opens it
 * too); what is typed is kept here and cleared on close.
 */
export function CommandPalette({
  entries,
  open,
  onOpenChange,
  shortcut = "k",
  label = "Search the schema",
  placeholder = "Search pages, models, enums and fields…",
}: {
  readonly entries: readonly PaletteEntry[];
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly shortcut?: string;
  readonly label?: string;
  readonly placeholder?: string;
}): ReactNode {
  const [query, setQuery] = useState("");
  useChord(shortcut, () => {
    onOpenChange(true);
  });
  return (
    <CommandPaletteView
      entries={entries}
      open={open}
      query={query}
      onQueryChange={setQuery}
      label={label}
      placeholder={placeholder}
      onClose={() => {
        setQuery("");
        onOpenChange(false);
      }}
    />
  );
}

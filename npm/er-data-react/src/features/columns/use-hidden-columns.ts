import { useMemo, useState } from "react";

import { loadString, saveString } from "@/features/storage/storage.js";
import { formatHidden, hiddenOf, parseHidden } from "@/utils/hidden-columns.js";

export type HiddenColumnsOptions = {
  /** Remembers the choice in the browser under this key. */
  readonly storageKey?: string | undefined;
  /** The hidden columns, when the host keeps them itself. */
  readonly hiddenColumns?: readonly string[] | undefined;
  readonly onHiddenColumnsChange?: ((hidden: readonly string[]) => void) | undefined;
};

function load(storageKey: string | undefined): ReadonlySet<string> {
  return storageKey === undefined ? new Set() : parseHidden(loadString(storageKey));
}

/**
 * The columns a table folds away: the host's when it hands them over (`hiddenColumns`), and
 * otherwise this view's own, remembered under `storageKey` when there is one. A grid shown another
 * table's key reads that table's choice.
 */
export function useHiddenColumns(
  columns: readonly string[],
  { storageKey, hiddenColumns, onHiddenColumnsChange }: HiddenColumnsOptions,
): readonly [ReadonlySet<string>, (hidden: ReadonlySet<string>) => void] {
  const [kept, setKept] = useState(() => ({ key: storageKey, hidden: load(storageKey) }));
  // Another key is another table: what was chosen for the last one is not this one's.
  const own = kept.key === storageKey ? kept.hidden : load(storageKey);
  if (kept.key !== storageKey) setKept({ key: storageKey, hidden: own });
  const hidden = useMemo(
    () => hiddenOf(columns, hiddenColumns ?? own),
    [columns, hiddenColumns, own],
  );
  const change = (next: ReadonlySet<string>) => {
    setKept({ key: storageKey, hidden: next });
    if (storageKey !== undefined) saveString(storageKey, formatHidden(next));
    onHiddenColumnsChange?.([...next]);
  };
  return [hidden, change];
}

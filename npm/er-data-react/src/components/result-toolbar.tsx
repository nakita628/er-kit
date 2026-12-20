import { SearchField } from "@heroui/react";
import type { ReactNode } from "react";

import { ColumnsPicker } from "@/components/ui/columns-picker.js";
import { ExportMenu } from "@/components/ui/export-menu.js";
import type { ResultExport } from "@/components/ui/export-menu.js";

export type ResultToolbarProps = {
  readonly query: string;
  readonly onQueryChange: (query: string) => void;
  /** How many rows the filter left, of how many. */
  readonly shown: number;
  readonly total: number;
  readonly columns: readonly string[];
  readonly hidden: ReadonlySet<string>;
  readonly onHiddenChange: (hidden: ReadonlySet<string>) => void;
  readonly onExport: (what: ResultExport) => void;
};

/**
 * Over a result: the filter, what it left, the columns to show, and the ways to take the rows away.
 * Pure. It wraps onto two lines on a narrow table rather than squeezing the filter.
 */
export function ResultToolbar({
  query,
  onQueryChange,
  shown,
  total,
  columns,
  hidden,
  onHiddenChange,
  onExport,
}: ResultToolbarProps): ReactNode {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-(--erk-line) bg-(--erk-surface) px-3 py-2">
      <SearchField
        className="min-w-0 flex-1 @md:max-w-[320px]"
        aria-label="Filter the rows"
        value={query}
        onChange={onQueryChange}
      >
        <SearchField.Group>
          <SearchField.SearchIcon />
          <SearchField.Input placeholder="Filter the rows…" />
          <SearchField.ClearButton />
        </SearchField.Group>
      </SearchField>
      <span className="text-[12.5px] text-(--erk-muted)" aria-live="polite">
        {query.trim() === ""
          ? `${total.toLocaleString()} ${total === 1 ? "row" : "rows"}`
          : `${shown.toLocaleString()} of ${total.toLocaleString()}`}
      </span>
      <span className="ml-auto flex gap-2">
        <ColumnsPicker columns={columns} hidden={hidden} onHiddenChange={onHiddenChange} />
        <ExportMenu onExport={onExport} />
      </span>
    </div>
  );
}

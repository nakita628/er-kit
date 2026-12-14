import { Button, Dropdown, SearchField } from "@heroui/react";
import type { ReactNode } from "react";
import { LuCopy, LuDownload } from "react-icons/lu";

import { ColumnsPicker } from "./columns-picker.js";

/** What the result can be taken away as. */
export type ResultExport = "copy-tsv" | "copy-csv" | "copy-json" | "download-csv" | "download-json";

const EXPORTS: readonly {
  readonly id: ResultExport;
  readonly label: string;
  readonly copy: boolean;
}[] = [
  { id: "copy-tsv", label: "Copy rows", copy: true },
  { id: "copy-csv", label: "Copy rows as CSV", copy: true },
  { id: "copy-json", label: "Copy rows as JSON", copy: true },
  { id: "download-csv", label: "Download CSV", copy: false },
  { id: "download-json", label: "Download JSON", copy: false },
];

function isExport(id: unknown): id is ResultExport {
  return EXPORTS.some((entry) => entry.id === id);
}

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
        <Dropdown>
          <Button variant="outline">
            <LuCopy size={15} aria-hidden="true" />
            <span className="@max-md:sr-only">Copy</span>
          </Button>
          <Dropdown.Popover placement="bottom end">
            <Dropdown.Menu
              aria-label="Copy or download the rows"
              onAction={(id) => {
                if (isExport(id)) onExport(id);
              }}
            >
              {EXPORTS.map((entry) => (
                <Dropdown.Item key={entry.id} id={entry.id} textValue={entry.label}>
                  {entry.copy ? (
                    <LuCopy size={14} aria-hidden="true" />
                  ) : (
                    <LuDownload size={14} aria-hidden="true" />
                  )}
                  {entry.label}
                </Dropdown.Item>
              ))}
            </Dropdown.Menu>
          </Dropdown.Popover>
        </Dropdown>
      </span>
    </div>
  );
}

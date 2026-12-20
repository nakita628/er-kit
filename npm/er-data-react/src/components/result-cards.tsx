import type { ReactNode } from "react";
import { LuChevronDown } from "react-icons/lu";

import { displayCell } from "../features/rows/rows.js";
import type { DataRow } from "../features/rows/rows.js";
import { MarkedText } from "./ui/marked-text.js";

/** How many columns a closed card reads out: enough to tell one row from the next. */
const SUMMARY_COLUMNS = 2;

function Value({
  value,
  query,
}: {
  readonly value: DataRow[string] | undefined;
  readonly query: string;
}) {
  const cell = value ?? null;
  return (
    <span className={cell === null ? "text-(--erk-faint) italic" : ""}>
      <MarkedText text={displayCell(cell)} query={query} />
    </span>
  );
}

/**
 * Rows as cards that fold shut, for a table too narrow to read on (a phone): a card per row,
 * closed to its first columns, open to every column, name and value one above the other. Pure:
 * the open cards are the browser's to keep.
 */
export function ResultCards({
  columns,
  rows,
  query,
  empty,
}: {
  readonly columns: readonly string[];
  readonly rows: readonly DataRow[];
  readonly query: string;
  readonly empty: ReactNode;
}): ReactNode {
  if (rows.length === 0) return empty;
  const summary = columns.slice(0, SUMMARY_COLUMNS);
  return (
    <ul className="flex flex-col gap-2 p-3">
      {rows.map((row, index) => (
        // A result row carries no identity of its own; its place is the only stable key.
        // oxlint-disable-next-line react/no-array-index-key
        <li key={index}>
          <details className="group overflow-hidden rounded-lg border border-(--erk-line-strong) bg-(--erk-surface)">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-3 font-(family-name:--erk-font-mono) text-[13px] [&::-webkit-details-marker]:hidden">
              {summary.map((column) => (
                <span key={column} className="min-w-0 truncate">
                  <span className="text-(--erk-faint)">{column} </span>
                  <Value value={row[column]} query={query} />
                </span>
              ))}
              <LuChevronDown
                size={16}
                aria-hidden="true"
                className="ml-auto shrink-0 text-(--erk-muted) transition-transform group-open:rotate-180"
              />
            </summary>
            <dl className="m-0 border-t border-(--erk-line) px-3 py-2 font-(family-name:--erk-font-mono) text-[13px]">
              {columns.map((column) => (
                <div key={column} className="py-1">
                  <dt className="text-[11px] text-(--erk-faint)">{column}</dt>
                  <dd className="m-0 break-all">
                    <Value value={row[column]} query={query} />
                  </dd>
                </div>
              ))}
            </dl>
          </details>
        </li>
      ))}
    </ul>
  );
}

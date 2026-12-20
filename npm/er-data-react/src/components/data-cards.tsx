import type { ReactNode } from "react";
import { LuChevronDown, LuPencil, LuTrash2 } from "react-icons/lu";

import { displayCell, rowId } from "../features/rows/rows.js";
import type { DataRow } from "../features/rows/rows.js";
import type { DataField } from "../types.js";
import { MarkedText } from "./ui/marked-text.js";

/** How many columns a closed card reads out: enough to tell one row from the next. */
const SUMMARY_COLUMNS = 2;

const ACTION =
  "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md px-3 text-[13px]";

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
 * A table's rows as cards that fold shut, for a table too narrow to edit cell by cell (a phone): a
 * card per row, closed to its first columns, open to every column and to Edit and Delete. Pure.
 */
export function DataCards({
  fields,
  rows,
  rowKey,
  query,
  editable,
  onEditRow,
  onDeleteRows,
  empty,
}: {
  readonly fields: readonly DataField[];
  readonly rows: readonly DataRow[];
  readonly rowKey: readonly string[];
  readonly query: string;
  readonly editable: boolean;
  readonly onEditRow: (row: DataRow) => void;
  readonly onDeleteRows: (rows: readonly DataRow[]) => void;
  readonly empty: ReactNode;
}): ReactNode {
  if (rows.length === 0) return empty;
  const summary = fields.slice(0, SUMMARY_COLUMNS);
  return (
    <ul className="flex flex-col gap-2 p-3">
      {rows.map((row) => (
        <li key={rowId(row, rowKey)}>
          <details className="group overflow-hidden rounded-lg border border-(--erk-line-strong) bg-(--erk-surface)">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-3 font-(family-name:--erk-font-mono) text-[13px] [&::-webkit-details-marker]:hidden">
              {summary.map((field) => (
                <span key={field.name} className="min-w-0 truncate">
                  <span className="text-(--erk-faint)">{field.name} </span>
                  <Value value={row[field.name]} query={query} />
                </span>
              ))}
              <LuChevronDown
                size={16}
                aria-hidden="true"
                className="ml-auto shrink-0 text-(--erk-muted) transition-transform group-open:rotate-180"
              />
            </summary>
            <dl className="m-0 border-t border-(--erk-line) px-3 py-2 font-(family-name:--erk-font-mono) text-[13px]">
              {fields.map((field) => (
                <div key={field.name} className="py-1">
                  <dt className="text-[11px] text-(--erk-faint)">{field.name}</dt>
                  <dd className="m-0 break-all">
                    <Value value={row[field.name]} query={query} />
                  </dd>
                </div>
              ))}
            </dl>
            {editable ? (
              <div className="flex gap-2 border-t border-(--erk-line) px-2 py-1">
                <button
                  type="button"
                  className={`${ACTION} text-(--erk-accent)`}
                  onClick={() => {
                    onEditRow(row);
                  }}
                >
                  <LuPencil size={14} aria-hidden="true" />
                  Edit
                </button>
                <button
                  type="button"
                  className={`${ACTION} ml-auto text-red-600`}
                  onClick={() => {
                    onDeleteRows([row]);
                  }}
                >
                  <LuTrash2 size={14} aria-hidden="true" />
                  Delete
                </button>
              </div>
            ) : null}
          </details>
        </li>
      ))}
    </ul>
  );
}

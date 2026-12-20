import { Table } from "@heroui/react";
import type { ReactNode } from "react";
import type { SortDescriptor } from "react-aria-components";

import { MarkedText } from "@/components/ui/marked-text.js";
import type { DataRow } from "@/types.js";
import { displayCell } from "@/utils/cell-text.js";
import type { RowSort } from "@/utils/sort-rows.js";

export type ResultGridProps = {
  readonly columns: readonly string[];
  readonly rows: readonly DataRow[];
  /** The filter the rows were narrowed with, to pick out where it matched. */
  readonly query: string;
  readonly sort: RowSort | null;
  readonly onSortChange: (sort: RowSort) => void;
  /** What the table says when no row is left. */
  readonly empty: ReactNode;
};

const COLUMN =
  "sticky top-0 z-10 border-b border-(--erk-line) bg-(--erk-surface) px-3 py-2 text-[12.5px] font-semibold whitespace-nowrap text-(--erk-muted) first:rounded-none last:rounded-none";
const CELL = "max-w-[360px] truncate px-3 py-1.5 align-top text-[12.5px]";

/** The sort as react-aria takes it: present only when there is one (its prop is not optional-undefined). */
function sortProps(sort: RowSort | null): { readonly sortDescriptor?: SortDescriptor } {
  return sort === null
    ? {}
    : { sortDescriptor: { column: sort.column, direction: sort.direction } };
}

/**
 * Rows as a table, a column per field, sortable by a click on a header. Pure: the rows come
 * filtered and sorted, and a click on a header is handed back as the sort asked for.
 */
export function ResultGrid({
  columns,
  rows,
  query,
  sort,
  onSortChange,
  empty,
}: ResultGridProps): ReactNode {
  return (
    <Table variant="secondary" className="min-h-0 flex-1 grid-rows-[minmax(0,1fr)]">
      <Table.ScrollContainer className="min-h-0 overflow-auto">
        <Table.Content
          aria-label="Rows"
          className="font-(family-name:--erk-font-mono)"
          {...sortProps(sort)}
          onSortChange={(next) => {
            onSortChange({ column: String(next.column), direction: next.direction });
          }}
        >
          <Table.Header>
            {columns.map((column, index) => (
              <Table.Column
                key={column}
                id={column}
                isRowHeader={index === 0}
                allowsSorting
                className={COLUMN}
              >
                {({ sortDirection }) => (
                  <Table.SortableColumnHeader
                    {...(sortDirection === undefined ? {} : { sortDirection })}
                  >
                    {column}
                  </Table.SortableColumnHeader>
                )}
              </Table.Column>
            ))}
          </Table.Header>
          <Table.Body renderEmptyState={() => empty}>
            {rows.map((row, index) => (
              // A result row carries no identity of its own; its place is the only stable key.
              // oxlint-disable-next-line react/no-array-index-key
              <Table.Row key={index} id={index}>
                {columns.map((column) => {
                  const value = row[column] ?? null;
                  return (
                    <Table.Cell
                      key={column}
                      textValue={displayCell(value)}
                      className={value === null ? `${CELL} text-(--erk-faint) italic` : CELL}
                    >
                      <MarkedText text={displayCell(value)} query={query} />
                    </Table.Cell>
                  );
                })}
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}

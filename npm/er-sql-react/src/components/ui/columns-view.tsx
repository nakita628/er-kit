import type { OutputColumn, StatementAnalysis, TableRef } from "er-sql";
import type { ReactNode } from "react";

import { HEADING, PILL, TD, TH } from "../../features/styles/classes.js";
import { tsUnion } from "../../features/types/types.js";

/** Where a table's name leads: the host's page for it, or nowhere (null). */
export type OpenTable = ((table: string) => void) | null;

function Source({
  source,
  onOpenTable,
}: {
  readonly source: OutputColumn["sources"][number];
  readonly onOpenTable: OpenTable;
}) {
  const label = `${source.table}.${source.column}`;
  if (onOpenTable === null) return <span className={PILL}>{label}</span>;
  return (
    <button
      type="button"
      className={`${PILL} cursor-pointer hover:border-(--erk-accent) hover:text-(--erk-accent-text)`}
      onClick={() => {
        onOpenTable(source.table);
      }}
    >
      {label}
    </button>
  );
}

function ColumnsTable({
  columns,
  onOpenTable,
}: {
  readonly columns: readonly OutputColumn[];
  readonly onOpenTable: OpenTable;
}) {
  return (
    <table className="w-full border-collapse font-(family-name:--erk-font-mono)">
      <thead>
        <tr>
          <th className={TH}>Column</th>
          <th className={TH}>Expression</th>
          <th className={TH}>Type</th>
          <th className={TH}>TypeScript</th>
          <th className={TH}>Comes from</th>
        </tr>
      </thead>
      <tbody>
        {columns.map((column, index) => (
          // Two output columns can share a name; their place is the only stable key.
          // oxlint-disable-next-line react/no-array-index-key
          <tr key={index}>
            <td className={`${TD} font-semibold text-(--erk-ink)`}>{column.name}</td>
            <td
              className={`${TD} max-w-[320px] truncate text-(--erk-muted)`}
              title={column.expression}
            >
              {column.expression}
            </td>
            <td className={`${TD} text-(--erk-muted)`}>{column.dataType ?? "—"}</td>
            <td className={TD}>
              <span
                className={
                  column.tsType === "unknown" ? "text-(--erk-faint)" : "text-(--erk-kind-output)"
                }
              >
                {tsUnion(column)}
              </span>
            </td>
            <td className={TD}>
              {column.sources.length === 0 ? (
                <span className="text-(--erk-faint)">computed</span>
              ) : (
                <span className="flex flex-wrap gap-1">
                  {column.sources.map((source) => (
                    <Source
                      key={`${source.table}.${source.column}`}
                      source={source}
                      onOpenTable={onOpenTable}
                    />
                  ))}
                </span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TableName({
  table,
  onOpenTable,
}: {
  readonly table: TableRef;
  readonly onOpenTable: OpenTable;
}) {
  if (onOpenTable === null || !table.known) {
    return (
      <span
        className={table.known ? "text-(--erk-ink)" : "text-(--erk-danger)"}
        title={table.known ? undefined : "Not in the schema"}
      >
        {table.name}
      </span>
    );
  }
  return (
    <button
      type="button"
      className="cursor-pointer text-(--erk-ink) hover:text-(--erk-accent-text)"
      onClick={() => {
        onOpenTable(table.name);
      }}
    >
      {table.name}
    </button>
  );
}

function TablesTable({
  tables,
  onOpenTable,
}: {
  readonly tables: readonly TableRef[];
  readonly onOpenTable: OpenTable;
}) {
  return (
    <table className="w-full border-collapse font-(family-name:--erk-font-mono)">
      <thead>
        <tr>
          <th className={TH}>Table</th>
          <th className={TH}>Alias</th>
          <th className={TH}>In</th>
          <th className={TH}>Columns used</th>
        </tr>
      </thead>
      <tbody>
        {tables.map((table) => (
          <tr key={table.nodeId}>
            <td className={`${TD} font-semibold`}>
              <TableName table={table} onOpenTable={onOpenTable} />
            </td>
            <td className={`${TD} text-(--erk-muted)`}>{table.alias ?? "—"}</td>
            <td className={`${TD} text-(--erk-muted)`}>{table.scope}</td>
            <td className={`${TD} text-(--erk-muted)`}>
              {table.columnsUsed.length === 0 ? "—" : table.columnsUsed.join(", ")}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * The columns of a statement's result and where each one comes from, and every table it touches.
 * Pure. A table's name leads to the host's page for it when the host gives `onOpenTable`.
 */
export function ColumnsView({
  statement,
  onOpenTable = null,
}: {
  readonly statement: StatementAnalysis;
  readonly onOpenTable?: OpenTable;
}): ReactNode {
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <div className={`${HEADING} px-4 pt-4`}>Result columns · {statement.columns.length}</div>
      {statement.columns.length === 0 ? (
        <p className="m-0 px-4 pb-4 text-[13px] text-(--erk-muted)">
          {statement.kind === "select"
            ? "The statement yields no columns."
            : "A write without RETURNING yields no rows."}
        </p>
      ) : (
        <ColumnsTable columns={statement.columns} onOpenTable={onOpenTable} />
      )}
      <div className={`${HEADING} px-4 pt-6`}>Tables · {statement.tables.length}</div>
      {statement.tables.length === 0 ? (
        <p className="m-0 px-4 pb-4 text-[13px] text-(--erk-muted)">
          The statement reads no table.
        </p>
      ) : (
        <TablesTable tables={statement.tables} onOpenTable={onOpenTable} />
      )}
    </div>
  );
}

import { Checkbox, Table } from "@heroui/react";
import type { ReactNode } from "react";
import { LuCopy, LuPencil } from "react-icons/lu";

import { CellInput } from "@/components/ui/cell-input.js";
import { MarkedText } from "@/components/ui/marked-text.js";
import type { DataField, DataRow } from "@/types.js";
import { displayCell } from "@/utils/cell-text.js";
import { keyLabel, rowId } from "@/utils/row-key.js";

/** The attributes a cell's content carries, for the grid's keys to find the cell the focus is in. */
function cellMarks(id: string, field: string): Readonly<Record<string, string>> {
  return { "data-erk-row": id, "data-erk-field": field };
}

/** The cell being typed into, and what has been typed. */
export type CellEdit = {
  readonly id: string;
  readonly field: string;
  readonly text: string;
  readonly error: string | null;
};

export type DataGridViewProps = {
  readonly fields: readonly DataField[];
  readonly rows: readonly DataRow[];
  /** The columns that name a row: the primary key, or every column. */
  readonly rowKey: readonly string[];
  readonly selected: ReadonlySet<string>;
  readonly onSelectedChange: (selected: ReadonlySet<string>) => void;
  readonly editing: CellEdit | null;
  readonly onEdit: (row: DataRow, field: DataField) => void;
  readonly onEditChange: (text: string) => void;
  readonly onEditCommit: () => void;
  readonly onEditCancel: () => void;
  /** Copies a cell's value; no button for it unless given. */
  readonly onCopy?: ((row: DataRow, field: DataField) => void) | undefined;
  /** The search the rows were found with, to pick out where it matched. */
  readonly query: string;
  readonly editable: boolean;
  readonly empty: ReactNode;
};

const COLUMN =
  "sticky top-0 z-10 border-b border-(--erk-line) bg-(--erk-surface) px-3 py-2 text-[12.5px] font-semibold whitespace-nowrap text-(--erk-muted) first:rounded-none last:rounded-none";
const CELL = "group/cell max-w-[360px] px-3 py-1 align-middle text-[12.5px]";

function SelectBox({
  label,
  isSelected,
  isIndeterminate = false,
  onChange,
}: {
  readonly label: string;
  readonly isSelected: boolean;
  readonly isIndeterminate?: boolean;
  readonly onChange: (isSelected: boolean) => void;
}) {
  return (
    <Checkbox
      slot={null}
      aria-label={label}
      isSelected={isSelected}
      isIndeterminate={isIndeterminate}
      onChange={onChange}
    >
      <Checkbox.Content>
        <Checkbox.Control>
          <Checkbox.Indicator />
        </Checkbox.Control>
      </Checkbox.Content>
    </Checkbox>
  );
}

const CELL_BUTTON =
  "invisible shrink-0 cursor-pointer rounded p-0.5 text-(--erk-muted) group-focus-within/cell:visible group-hover/cell:visible hover:text-(--erk-accent)";

function ValueCell({
  id,
  row,
  field,
  query,
  editable,
  onEdit,
  onCopy,
}: {
  readonly id: string;
  readonly row: DataRow;
  readonly field: DataField;
  readonly query: string;
  readonly editable: boolean;
  readonly onEdit: (row: DataRow, field: DataField) => void;
  readonly onCopy: ((row: DataRow, field: DataField) => void) | undefined;
}) {
  const value = row[field.name] ?? null;
  return (
    <span
      {...cellMarks(id, field.name)}
      className="flex items-center gap-1"
      onDoubleClick={() => {
        if (editable) onEdit(row, field);
      }}
    >
      <span
        className={`min-w-0 flex-1 truncate ${value === null ? "text-(--erk-faint) italic" : ""}`}
      >
        <MarkedText text={displayCell(value)} query={query} />
      </span>
      {editable ? (
        <button
          type="button"
          aria-label={`Edit ${field.name}`}
          className={CELL_BUTTON}
          onClick={() => {
            onEdit(row, field);
          }}
        >
          <LuPencil size={12} aria-hidden="true" />
        </button>
      ) : null}
      {onCopy === undefined ? null : (
        <button
          type="button"
          aria-label={`Copy ${field.name}`}
          className={CELL_BUTTON}
          onClick={() => {
            onCopy(row, field);
          }}
        >
          <LuCopy size={12} aria-hidden="true" />
        </button>
      )}
    </span>
  );
}

/**
 * A page of a table's rows, editable in place: a click on a cell's pencil (or a double click on the
 * cell) opens a box over it, Enter saves, Escape leaves it as it was; the button beside the pencil
 * copies the cell. Rows are picked with their checkboxes. Pure: the edit, the picked rows and the rows themselves are the caller's.
 */
export function DataGridView(props: DataGridViewProps): ReactNode {
  const { fields, rows, rowKey, selected, editing, editable } = props;
  const ids = rows.map((row) => rowId(row, rowKey));
  return (
    <Table variant="secondary" className="min-h-0 flex-1 grid-rows-[minmax(0,1fr)]">
      <Table.ScrollContainer className="min-h-0 overflow-auto">
        <Table.Content aria-label="Rows" className="font-(family-name:--erk-font-mono)">
          <Table.Header>
            {editable ? (
              <Table.Column className={`${COLUMN} w-10`}>
                <SelectBox
                  label="Select every row on this page"
                  isSelected={rows.length > 0 && selected.size === rows.length}
                  isIndeterminate={selected.size > 0 && selected.size < rows.length}
                  onChange={(isSelected) => {
                    props.onSelectedChange(isSelected ? new Set(ids) : new Set());
                  }}
                />
              </Table.Column>
            ) : null}
            {fields.map((field, index) => (
              <Table.Column
                key={field.name}
                id={field.name}
                isRowHeader={index === 0}
                className={COLUMN}
              >
                {field.name}
              </Table.Column>
            ))}
          </Table.Header>
          <Table.Body renderEmptyState={() => props.empty}>
            {rows.map((row, index) => {
              const id = ids[index] ?? String(index);
              return (
                <Table.Row key={id} id={id}>
                  {editable ? (
                    <Table.Cell className={CELL}>
                      <SelectBox
                        label={`Select ${keyLabel(row, rowKey)}`}
                        isSelected={selected.has(id)}
                        onChange={(isSelected) => {
                          const next = new Set(selected);
                          if (isSelected) next.add(id);
                          else next.delete(id);
                          props.onSelectedChange(next);
                        }}
                      />
                    </Table.Cell>
                  ) : null}
                  {fields.map((field) => (
                    <Table.Cell
                      key={field.name}
                      textValue={displayCell(row[field.name] ?? null)}
                      className={CELL}
                    >
                      {editing?.id === id && editing.field === field.name ? (
                        <CellInput
                          field={field}
                          value={editing.text}
                          error={editing.error}
                          takesFocus
                          onChange={props.onEditChange}
                          onCommit={props.onEditCommit}
                          onCancel={props.onEditCancel}
                        />
                      ) : (
                        <ValueCell
                          id={id}
                          row={row}
                          field={field}
                          query={props.query}
                          editable={editable}
                          onEdit={props.onEdit}
                          onCopy={props.onCopy}
                        />
                      )}
                    </Table.Cell>
                  ))}
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}

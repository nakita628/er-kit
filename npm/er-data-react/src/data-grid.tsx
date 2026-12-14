import { resolvePalette, themeVariables } from "./theme/index.js";
import type { Palette, Theme } from "./theme/index.js";
import { NARROW_WIDTH, useWidth } from "./ui/index.js";
import { toast } from "@heroui/react";
import { memo, useMemo, useState } from "react";
import type { NamedExoticComponent, ReactNode } from "react";

import { ConfirmDialog } from "./components/confirm-dialog.js";
import { DataCards } from "./components/data-cards.js";
import { DataGridView } from "./components/data-grid-view.js";
import { DataToolbar } from "./components/data-toolbar.js";
import { Pager } from "./components/pager.js";
import { RecordForm } from "./components/record-form.js";
import { useEditing } from "./hooks/use-editing.js";
import type { EditHandlers, Editing } from "./hooks/use-editing.js";
import { draftErrors } from "./lib/input.js";
import { keyLabel, rowId } from "./lib/rows.js";
import type { DataRow } from "./lib/rows.js";
import type { DataField } from "./types.js";

const NO_PALETTE: Partial<Palette> = {};
const PAGE_SIZE = 100;

export type DataGridProps = Omit<EditHandlers, "onError"> & {
  /** The table's name, for the dialogs: `Add a row to users`. */
  readonly table: string;
  readonly fields: readonly DataField[];
  /** One page of rows, as the host fetched it. */
  readonly rows: readonly DataRow[];
  /** How many rows the search finds in all, over every page. */
  readonly total: number;
  /** Where the page starts. */
  readonly skip: number;
  readonly pageSize?: number;
  readonly onPage: (skip: number) => void;
  /** The search; the host runs it over the whole table and hands back the page. */
  readonly search: string;
  readonly onSearchChange: (search: string) => void;
  readonly loading?: boolean;
  /** Called when a save fails: a HeroUI toast unless given. */
  readonly onError?: (error: unknown) => void;
  readonly theme?: Theme;
  readonly palette?: Partial<Palette>;
  /** `auto` (the default): cards on a narrow table (a phone), a grid on a wide one. */
  readonly view?: "auto" | "grid" | "cards";
  readonly className?: string;
};

function toastError(error: unknown) {
  toast.danger(error instanceof Error ? error.message : "The change could not be saved.");
}

/** The columns that name a row to the database: its primary key, or every column without one. */
function rowKeyOf(fields: readonly DataField[]) {
  const key = fields.filter((field) => field.isId).map((field) => field.name);
  return key.length > 0 ? key : fields.map((field) => field.name);
}

/** The form a row is added or edited in, and the confirmation before rows are deleted. */
function Dialogs({
  table,
  fields,
  rowKey,
  editing,
}: {
  readonly table: string;
  readonly fields: readonly DataField[];
  readonly rowKey: readonly string[];
  readonly editing: Editing;
}) {
  const form = editing.form;
  return (
    <>
      <RecordForm
        isOpen={form !== null}
        title={form?.row === null ? `Add a row to ${table}` : `Edit a row of ${table}`}
        fields={fields}
        draft={form?.draft ?? {}}
        errors={form?.tried === true ? draftErrors(fields, form.draft) : {}}
        submitLabel={form?.row === null ? "Add" : "Save"}
        isPending={editing.pending}
        onDraftChange={editing.changeForm}
        onSubmit={editing.submitForm}
        onClose={editing.closeForm}
      />
      <ConfirmDialog
        isOpen={editing.confirming !== null}
        title={`Delete ${editing.confirming?.length ?? 0} ${editing.confirming?.length === 1 ? "row" : "rows"} of ${table}?`}
        detail={
          <ul className="m-0 list-none p-0 font-(family-name:--erk-font-mono) text-[12.5px]">
            {(editing.confirming ?? []).slice(0, 10).map((row) => (
              <li key={keyLabel(row, rowKey)}>{keyLabel(row, rowKey)}</li>
            ))}
          </ul>
        }
        confirmLabel="Delete"
        isPending={editing.pending}
        onConfirm={editing.confirmDelete}
        onOpenChange={(open) => {
          if (!open) editing.cancelDelete();
        }}
      />
    </>
  );
}

function DataGridComponent(props: DataGridProps): ReactNode {
  const { table, fields, rows, onInsert, onUpdate, onDelete, theme = "light" } = props;
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const rowKey = useMemo(() => rowKeyOf(fields), [fields]);
  const shown = useMemo(() => fields.filter((field) => !hidden.has(field.name)), [fields, hidden]);
  const handlers = useMemo(
    () => ({ onInsert, onUpdate, onDelete, onError: props.onError ?? toastError }),
    [onInsert, onUpdate, onDelete, props.onError],
  );
  const editing = useEditing({ fields, rows, rowKey }, handlers, () => {
    setSelected(new Set());
  });
  const editable = onInsert !== undefined || onUpdate !== undefined || onDelete !== undefined;
  const cards =
    props.view === "cards" || (props.view !== "grid" && width !== null && width < NARROW_WIDTH);
  const empty = (
    <p className="m-0 px-6 py-8 text-center text-[13px] text-(--erk-muted)">
      {props.search.trim() === ""
        ? `No rows in ${table}.`
        : `No row of ${table} matches the search.`}
    </p>
  );
  return (
    <div
      ref={ref}
      className={`@container flex size-full min-h-0 flex-col bg-(--erk-canvas) font-(family-name:--erk-font-sans) text-(--erk-ink) ${props.className ?? ""}`.trimEnd()}
      style={themeVariables(resolvePalette(theme, props.palette ?? NO_PALETTE))}
    >
      <DataToolbar
        search={props.search}
        onSearchChange={(search) => {
          setSelected(new Set());
          props.onSearchChange(search);
        }}
        columns={fields.map((field) => field.name)}
        hidden={hidden}
        onHiddenChange={setHidden}
        editable={editable}
        selectedCount={selected.size}
        onAdd={() => {
          editing.openForm(null);
        }}
        onDeleteSelected={() => {
          editing.requestDelete(rows.filter((row) => selected.has(rowId(row, rowKey))));
        }}
        isLoading={props.loading === true || editing.pending}
      />
      {width !== null &&
        (cards ? (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <DataCards
              fields={shown}
              rows={rows}
              rowKey={rowKey}
              query={props.search}
              editable={editable}
              onEditRow={editing.openForm}
              onDeleteRows={editing.requestDelete}
              empty={empty}
            />
          </div>
        ) : (
          <DataGridView
            fields={shown}
            rows={rows}
            rowKey={rowKey}
            selected={selected}
            onSelectedChange={setSelected}
            editing={editing.cell}
            onEdit={editing.startCell}
            onEditChange={editing.changeCell}
            onEditCommit={editing.commitCell}
            onEditCancel={editing.cancelCell}
            query={props.search}
            editable={onUpdate !== undefined}
            empty={empty}
          />
        ))}
      <div className="border-t border-(--erk-line) bg-(--erk-surface) px-3 py-2">
        <Pager
          total={props.total}
          skip={props.skip}
          pageSize={props.pageSize ?? PAGE_SIZE}
          onPage={(skip) => {
            setSelected(new Set());
            props.onPage(skip);
          }}
        />
      </div>
      <Dialogs table={table} fields={fields} rowKey={rowKey} editing={editing} />
    </div>
  );
}

/**
 * A table's rows, one page at a time, to read and to change: a cell edited in place, a row added
 * or edited in a form, the picked rows deleted after a confirmation that names them. The host
 * fetches the page and runs the search, the inserts, the updates and the deletes; this decides
 * what to send (nothing it can see is wrong, nothing that did not change). On a narrow table (a
 * phone) the rows are cards that fold shut, edited in the form. Fills its parent; give it a height.
 */
export const DataGrid: NamedExoticComponent<DataGridProps> = memo(DataGridComponent);

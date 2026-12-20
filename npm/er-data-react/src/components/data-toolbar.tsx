import { Button, SearchField } from "@heroui/react";
import type { ReactNode } from "react";
import { LuPlus, LuTrash2 } from "react-icons/lu";

import { ColumnsPicker } from "@/components/ui/columns-picker.js";
import { ExportMenu } from "@/components/ui/export-menu.js";
import type { ResultExport } from "@/components/ui/export-menu.js";

export type DataToolbarProps = {
  /** The search the table is narrowed by; the host runs it, over every row rather than the page. */
  readonly search: string;
  readonly onSearchChange: (search: string) => void;
  readonly columns: readonly string[];
  readonly hidden: ReadonlySet<string>;
  readonly onHiddenChange: (hidden: ReadonlySet<string>) => void;
  /** Takes the rows of the page away, copied or downloaded; no menu for it unless given. */
  readonly onExport?: ((what: ResultExport) => void) | undefined;
  readonly editable: boolean;
  readonly selectedCount: number;
  readonly onAdd: () => void;
  readonly onDeleteSelected: () => void;
  readonly isLoading: boolean;
};

/**
 * Over a table being edited: the search, the columns to show, the ways to take the page away,
 * adding a row and deleting the picked ones. Pure. Wraps onto two lines on a narrow table, the buttons down to their icons.
 */
export function DataToolbar(props: DataToolbarProps): ReactNode {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-(--erk-line) bg-(--erk-surface) px-3 py-2">
      <SearchField
        className="min-w-0 flex-1 @md:max-w-[320px]"
        aria-label="Search the table"
        value={props.search}
        onChange={props.onSearchChange}
      >
        <SearchField.Group>
          <SearchField.SearchIcon />
          <SearchField.Input placeholder="Search the table…" />
          <SearchField.ClearButton />
        </SearchField.Group>
      </SearchField>
      {props.isLoading ? (
        <span className="text-[12.5px] text-(--erk-muted)" aria-live="polite">
          Loading…
        </span>
      ) : null}
      <span className="ml-auto flex gap-2">
        <ColumnsPicker
          columns={props.columns}
          hidden={props.hidden}
          onHiddenChange={props.onHiddenChange}
        />
        {props.onExport === undefined ? null : <ExportMenu onExport={props.onExport} />}
        {props.editable && props.selectedCount > 0 ? (
          <Button variant="danger-soft" onPress={props.onDeleteSelected}>
            <LuTrash2 size={15} aria-hidden="true" />
            <span className="@max-md:sr-only">Delete {props.selectedCount}</span>
          </Button>
        ) : null}
        {props.editable ? (
          <Button onPress={props.onAdd}>
            <LuPlus size={15} aria-hidden="true" />
            <span className="@max-md:sr-only">Add row</span>
          </Button>
        ) : null}
      </span>
    </div>
  );
}

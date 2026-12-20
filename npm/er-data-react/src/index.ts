// Data views for an ER schema's database: the rows of a SELECT, and the grid and form a table is
// edited in. Styled with Tailwind CSS v4 and HeroUI: the host's stylesheet adds
// `@import 'er-data-react/tailwind.css';` after Tailwind and HeroUI's own.
//
// The shells (`ResultTable`, `DataGrid`) keep the state; every other component is pure, and what an
// edit comes to is decided by pure functions (`planCell`, `planForm`) before anything is sent.
export { DataCards } from "./components/data-cards.js";
export { DataGridView } from "./components/data-grid-view.js";
export type { CellEdit, DataGridViewProps } from "./components/data-grid-view.js";
export { DataToolbar } from "./components/data-toolbar.js";
export type { DataToolbarProps } from "./components/data-toolbar.js";
export { RecordForm } from "./components/record-form.js";
export type { RecordFormProps } from "./components/record-form.js";
export { ResultCards } from "./components/result-cards.js";
export { ResultGrid } from "./components/result-grid.js";
export type { ResultGridProps } from "./components/result-grid.js";
export { ResultToolbar } from "./components/result-toolbar.js";
export type { ResultToolbarProps } from "./components/result-toolbar.js";
export { CellInput } from "./components/ui/cell-input.js";
export type { CellInputProps } from "./components/ui/cell-input.js";
export { ColumnsPicker } from "./components/ui/columns-picker.js";
export { ConfirmDialog } from "./components/ui/confirm-dialog.js";
export { ExportMenu } from "./components/ui/export-menu.js";
export type { ResultExport } from "./components/ui/export-menu.js";
export { Pager } from "./components/ui/pager.js";
export { DataGrid } from "./features/data-grid/data-grid.js";
export type { DataGridProps } from "./features/data-grid/data-grid.js";
export { planCell, planForm } from "./features/editing/editing.js";
export type { EditPlan } from "./features/editing/editing.js";
export {
  draftErrors,
  draftOf,
  inputError,
  insertValues,
  parseInput,
  updateValues,
} from "./features/editing/input.js";
export type { EditHandlers } from "./features/editing/use-editing.js";
export type { ExportOutcome } from "./features/export/use-export.js";
export { pageOf } from "./features/paging/paging.js";
export type { Page } from "./features/paging/paging.js";
export { ResultTable } from "./features/result-table/result-table.js";
export type { ResultTableProps } from "./features/result-table/result-table.js";
export {
  compareCells,
  displayCell,
  editableText,
  filterRows,
  keyLabel,
  keyOf,
  rowId,
  sortRows,
  toCsv,
  toJson,
  toTsv,
} from "./features/rows/rows.js";
export type { CellValue, DataRow, RowSort, SortDirection } from "./features/rows/rows.js";
export type { DataField, Draft, FieldInput } from "./types.js";

// Data views for an ER schema's database: the rows of a SELECT, and the grid and form a table is
// edited in. Styled with Tailwind CSS v4 and HeroUI: the host's stylesheet adds
// `@import 'er-data-react/tailwind.css';` after Tailwind and HeroUI's own.
//
// The shells (`ResultTable`, `DataGrid`) keep the state; every other component is pure, and what an
// edit comes to is decided by pure functions (`planCell`, `planForm`) before anything is sent.
export { CellInput } from "./components/cell-input.js";
export type { CellInputProps } from "./components/cell-input.js";
export { ColumnsPicker } from "./components/columns-picker.js";
export { ConfirmDialog } from "./components/confirm-dialog.js";
export { DataCards } from "./components/data-cards.js";
export { DataGridView } from "./components/data-grid-view.js";
export type { CellEdit, DataGridViewProps } from "./components/data-grid-view.js";
export { DataToolbar } from "./components/data-toolbar.js";
export type { DataToolbarProps } from "./components/data-toolbar.js";
export { Pager } from "./components/pager.js";
export { RecordForm } from "./components/record-form.js";
export type { RecordFormProps } from "./components/record-form.js";
export { ResultCards } from "./components/result-cards.js";
export { ResultGrid } from "./components/result-grid.js";
export type { ResultGridProps } from "./components/result-grid.js";
export { ResultToolbar } from "./components/result-toolbar.js";
export type { ResultToolbarProps } from "./components/result-toolbar.js";
export { ExportMenu } from "./components/export-menu.js";
export type { ResultExport } from "./components/export-menu.js";
export type { ExportOutcome } from "./hooks/use-export.js";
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
} from "./lib/rows.js";
export type { CellValue, DataRow, RowSort, SortDirection } from "./lib/rows.js";
export { DataGrid } from "./data-grid.js";
export type { DataGridProps } from "./data-grid.js";
export type { EditHandlers } from "./hooks/use-editing.js";
export { planCell, planForm } from "./lib/editing.js";
export type { EditPlan } from "./lib/editing.js";
export {
  draftErrors,
  draftOf,
  inputError,
  insertValues,
  parseInput,
  updateValues,
} from "./lib/input.js";
export { pageOf } from "./lib/paging.js";
export type { Page } from "./lib/paging.js";
export { ResultTable } from "./result-table.js";
export type { ResultTableProps } from "./result-table.js";
export type { DataField, Draft, FieldInput } from "./types.js";

// The parts of a schema Studio's screen that the studios share, as React components on Tailwind
// CSS v4 and HeroUI. The host's stylesheet adds `@import 'er-studio-react/tailwind.css';` after
// Tailwind and HeroUI's own. The shells (SplitPane, CopyButton, the schema's error line) keep the
// state; every component under them is pure, and every helper they read is exported.
export { DetailsPanel } from "./components/details-panel.js";
export { Models as DocsModels } from "./components/docs-models.js";
export { Types as DocsTypes } from "./components/docs-types.js";
export { FieldsTableView } from "./components/fields-table-view.js";
export type { SchemaNames } from "./components/fields-table-view.js";
export { ResultPane } from "./components/result-pane.js";
export type { ResultTab } from "./components/result-pane.js";
export { StatementsList } from "./components/statements-list.js";
export type { CopyRenderer } from "./components/statements-list.js";
export { CodeBlock } from "./components/ui/code-block.js";
export { CommandPaletteView } from "./components/ui/command-palette-view.js";
export type { PaletteEntry } from "./components/ui/command-palette-view.js";
export { DiagnosticsList } from "./components/ui/diagnostics-list.js";
export type { ListedDiagnostic } from "./components/ui/diagnostics-list.js";
export { Toc as DocsToc } from "./components/ui/docs-toc.js";
export { EnumView } from "./components/ui/enum-view.js";
export { ErrorBand, ErrorChip } from "./components/ui/error-details.js";
export { FieldMark } from "./components/ui/field-mark.js";
export { IconCopyButton } from "./components/ui/icon-copy-button.js";
export { ModeSwitch } from "./components/ui/mode-switch.js";
export { PaletteButton } from "./components/ui/palette-button.js";
export { ShellLayout } from "./components/ui/shell-layout.js";
export { SidebarFrame } from "./components/ui/sidebar-frame.js";
export type { NavItem, StatusLine } from "./components/ui/sidebar-frame.js";
export { SplitLayout } from "./components/ui/split-layout.js";
export { TypeLink } from "./components/ui/type-link.js";
export { CopyButton } from "./features/clipboard/copy-button.js";
export { copyText } from "./features/clipboard/copy-text.js";
export { CommandPalette } from "./features/command-palette/command-palette.js";
export { search, segments } from "./features/command-palette/fuzzy.js";
export { schemaEntries } from "./features/command-palette/schema-entries.js";
export type {
  EntryLabels,
  PaletteSchema,
  SchemaRoutes,
} from "./features/command-palette/schema-entries.js";
export { isChord, shortcutLabel } from "./features/command-palette/shortcut.js";
export { useChord } from "./features/command-palette/use-chord.js";
export { DocsView } from "./features/docs/docs-view.js";
export { fieldTypeAnchor, refLabel, typeRefAnchor, typeSectionId } from "./features/docs/docs.js";
export type {
  Docs,
  DocsEnum,
  DocsField,
  DocsModel,
  DocsOperation,
  DocsType,
  DocsTypeRef,
  SectionKind,
  TypeLocation,
} from "./features/docs/docs.js";
export { FieldsTable } from "./features/fields/fields-table.js";
export {
  CARDINALITY_LABELS,
  enumUses,
  filterFields,
  relationsOf,
} from "./features/fields/fields.js";
export type { RelationView, StudioField } from "./features/fields/fields.js";
export { highlight } from "./features/highlight/highlight.js";
export type { Token } from "./features/highlight/highlight.js";
export {
  isUnder,
  SHELL_NARROW_WIDTH,
  sidebarShown,
  SPLIT_STACK_WIDTH,
  splitDirection,
} from "./features/responsive/responsive.js";
export { useWidth } from "./features/responsive/use-width.js";
export type { LinkProps, LinkRenderer, StudioTarget } from "./features/routes/routes.js";
export {
  placeholderOf,
  rowSummary,
  runStatus,
  shownStatements,
  sqlStatus,
  statementCount,
  tableOf,
  touchedHighlight,
} from "./features/run/run.js";
export type {
  Dialect as RunDialect,
  RunResult,
  SentStatement,
  SqlPreview,
} from "./features/run/run.js";
export { errorCount, schemaProblems } from "./features/schema-error/problems.js";
export type { FileDiagnostic } from "./features/schema-error/problems.js";
export { SchemaErrorBanner, SchemaErrorStatus } from "./features/schema-error/schema-error.js";
export { useDebounced } from "./features/search/use-debounced.js";
export { StudioShell } from "./features/shell/studio-shell.js";
export { SplitPane } from "./features/split/split-pane.js";
export {
  clampRatio,
  parseRatio,
  ratioAfterKey,
  ratioAt,
  splitGrid,
} from "./features/split/split.js";
export type { Direction } from "./features/split/split.js";
export { useSplit } from "./features/split/use-split.js";
export type { Split } from "./features/split/use-split.js";
export {
  loadPositions,
  loadString,
  savePositions,
  saveString,
} from "./features/storage/storage.js";
export type { Positions } from "./features/storage/storage.js";
export { CODE, HEADING, PAGE_TITLE, PILL, TH } from "./features/styles/classes.js";
export { applyTheme, prefersDark } from "./features/theme/document.js";
export { nextTheme, resolveTheme } from "./features/theme/theme-choice.js";
export { useThemeChoice } from "./features/theme/use-theme-choice.js";

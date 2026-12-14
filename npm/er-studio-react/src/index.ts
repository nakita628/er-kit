// The parts of a schema Studio's screen that the studios share, as React components on Tailwind
// CSS v4 and HeroUI. The host's stylesheet adds `@import 'er-studio-react/tailwind.css';` after
// Tailwind and HeroUI's own. The shells (SplitPane, CopyButton, the schema's error line) keep the
// state; every component under them is pure, and every helper they read is exported.
export { CommandPalette } from "./command-palette.js";
export { CodeBlock } from "./components/code-block.js";
export { CommandPaletteView } from "./components/command-palette-view.js";
export type { PaletteEntry } from "./components/command-palette-view.js";
export { DetailsPanel } from "./components/details-panel.js";
export { Models as DocsModels } from "./components/docs/models.js";
export { Toc as DocsToc } from "./components/docs/toc.js";
export { TypeLink } from "./components/docs/type-link.js";
export { Types as DocsTypes } from "./components/docs/types.js";
export { DiagnosticsList } from "./components/diagnostics-list.js";
export type { ListedDiagnostic } from "./components/diagnostics-list.js";
export { EnumView } from "./components/enum-view.js";
export { ErrorBand, ErrorChip } from "./components/error-details.js";
export { FieldMark } from "./components/field-mark.js";
export { FieldsTableView } from "./components/fields-table-view.js";
export type { SchemaNames } from "./components/fields-table-view.js";
export { IconCopyButton } from "./components/icon-copy-button.js";
export { ModeSwitch } from "./components/mode-switch.js";
export { PaletteButton } from "./components/palette-button.js";
export { schemaEntries } from "./components/schema-entries.js";
export type { EntryLabels, PaletteSchema, SchemaRoutes } from "./components/schema-entries.js";
export { ResultPane } from "./components/result-pane.js";
export type { ResultTab } from "./components/result-pane.js";
export { ShellLayout } from "./components/shell-layout.js";
export { SidebarFrame } from "./components/sidebar-frame.js";
export type { NavItem, StatusLine } from "./components/sidebar-frame.js";
export { SplitLayout } from "./components/split-layout.js";
export { StatementsList } from "./components/statements-list.js";
export type { CopyRenderer } from "./components/statements-list.js";
export { applyTheme, prefersDark } from "./browser/document.js";
export { loadPositions, loadString, savePositions, saveString } from "./browser/storage.js";
export type { Positions } from "./browser/storage.js";
export { CopyButton } from "./copy-button.js";
export { copyText } from "./copy-text.js";
export { DocsView } from "./docs-view.js";
export { FieldsTable } from "./fields-table.js";
export { useChord } from "./hooks/use-chord.js";
export { useDebounced } from "./hooks/use-debounced.js";
export { useSplit } from "./hooks/use-split.js";
export type { Split } from "./hooks/use-split.js";
export { useThemeChoice } from "./hooks/use-theme-choice.js";
export { useWidth } from "./hooks/use-width.js";
export { CODE, HEADING, PAGE_TITLE, PILL, TH } from "./lib/classes.js";
export { fieldTypeAnchor, refLabel, typeRefAnchor, typeSectionId } from "./lib/docs.js";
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
} from "./lib/docs.js";
export { search, segments } from "./lib/fuzzy.js";
export { CARDINALITY_LABELS, enumUses, filterFields, relationsOf } from "./lib/fields.js";
export type { RelationView, StudioField } from "./lib/fields.js";
export { highlight } from "./lib/highlight.js";
export type { Token } from "./lib/highlight.js";
export { errorCount, schemaProblems } from "./lib/problems.js";
export {
  isUnder,
  SHELL_NARROW_WIDTH,
  sidebarShown,
  SPLIT_STACK_WIDTH,
  splitDirection,
} from "./lib/responsive.js";
export {
  placeholderOf,
  rowSummary,
  runStatus,
  shownStatements,
  sqlStatus,
  statementCount,
  tableOf,
  touchedHighlight,
} from "./lib/run.js";
export type { Dialect as RunDialect, RunResult, SentStatement, SqlPreview } from "./lib/run.js";
export type { LinkProps, LinkRenderer, StudioTarget } from "./lib/routes.js";
export type { FileDiagnostic } from "./lib/problems.js";
export { clampRatio, parseRatio, ratioAfterKey, ratioAt, splitGrid } from "./lib/split.js";
export type { Direction } from "./lib/split.js";
export { isChord, shortcutLabel } from "./lib/shortcut.js";
export { nextTheme, resolveTheme } from "./lib/theme-choice.js";
export { SchemaErrorBanner, SchemaErrorStatus } from "./schema-error.js";
export { SplitPane } from "./split-pane.js";
export { StudioShell } from "./studio-shell.js";

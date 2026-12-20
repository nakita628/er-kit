// The SQL views as React components, on er-sql's analysis: a CodeMirror editor that completes
// the schema and marks what the analysis found, the data-flow graph (React Flow), the result
// columns and their lineage, the inferred TypeScript types, the parameter fields and the query
// plan. Styled with Tailwind CSS v4 and HeroUI: the host's stylesheet adds
// `@import 'er-sql-react/tailwind.css';` after Tailwind and HeroUI's own.
//
// `SqlEditor` and `FlowView` keep the state; every other component is pure.
export { ColumnsView } from "./components/ui/columns-view.js";
export type { OpenTable } from "./components/ui/columns-view.js";
export { FlowNode } from "./components/ui/flow-node.js";
export type { FlowNodeType } from "./components/ui/flow-node.js";
export { ParamsPanel } from "./components/ui/params-panel.js";
export { PlanView } from "./components/ui/plan-view.js";
export { TypeView } from "./components/ui/type-view.js";
export { aliasesOf, namedAt, namespaceOf } from "./features/editor/editor.js";
export type { EditorTable, Named, TextRange } from "./features/editor/editor.js";
export { SqlEditor } from "./features/editor/sql-editor.js";
export type { SqlEditorProps } from "./features/editor/sql-editor.js";
export { flowEdges, flowNodes } from "./features/flow/flow-graph.js";
export { autoLayout as flowLayout } from "./features/flow/flow-layout.js";
export { FlowView } from "./features/flow/flow-view.js";
export type { FlowViewProps } from "./features/flow/flow-view.js";
export {
  bindValues,
  defaultParamInput,
  paramInputsOf,
  paramKey,
  parseParamInput,
} from "./features/params/params.js";
export { formatType, rowNoteOf, tsUnion, typesSnippet } from "./features/types/types.js";

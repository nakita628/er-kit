// The SQL views as React components, on er-sql's analysis: a CodeMirror editor that completes
// the schema and marks what the analysis found, the data-flow graph (React Flow), the result
// columns and their lineage, the inferred TypeScript types, the parameter fields and the query
// plan. Styled with Tailwind CSS v4 and HeroUI: the host's stylesheet adds
// `@import 'er-sql-react/tailwind.css';` after Tailwind and HeroUI's own.
//
// `SqlEditor` and `FlowView` keep the state; every other component is pure.
export { ColumnsView } from "./components/columns-view.js";
export type { OpenTable } from "./components/columns-view.js";
export { FlowNode } from "./components/flow-node.js";
export type { FlowNodeType } from "./components/flow-node.js";
export { ParamsPanel } from "./components/params-panel.js";
export { PlanView } from "./components/plan-view.js";
export { TypeView } from "./components/type-view.js";
export { FlowView } from "./flow-view.js";
export type { FlowViewProps } from "./flow-view.js";
export { aliasesOf, namedAt, namespaceOf } from "./lib/editor.js";
export type { EditorTable, Named, TextRange } from "./lib/editor.js";
export { flowEdges, flowNodes } from "./lib/flow-graph.js";
export { autoLayout as flowLayout } from "./lib/flow-layout.js";
export {
  bindValues,
  defaultParamInput,
  paramInputsOf,
  paramKey,
  parseParamInput,
} from "./lib/params.js";
export { formatType, rowNoteOf, tsUnion, typesSnippet } from "./lib/types.js";
export { SqlEditor } from "./sql-editor.js";
export type { SqlEditorProps } from "./sql-editor.js";

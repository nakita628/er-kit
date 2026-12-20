// The SQL views as React components, on er-sql's analysis: a CodeMirror editor that completes
// the schema and marks what the analysis found, the data-flow graph (React Flow), the result
// columns and their lineage, the inferred TypeScript types, the parameter fields and the query
// plan. Styled with Tailwind CSS v4 and HeroUI: the host's stylesheet adds
// `@import 'er-sql-react/tailwind.css';` after Tailwind and HeroUI's own.
//
// `SqlEditor` and `FlowView` keep the state; every other component is pure.
export { ColumnsView } from "@/components/ui/columns-view.js";
export type { OpenTable } from "@/components/ui/columns-view.js";
export { FlowNode } from "@/components/ui/flow-node.js";
export type { FlowNodeType } from "@/components/ui/flow-node.js";
export { ParamsPanel } from "@/components/ui/params-panel.js";
export { PlanView } from "@/components/ui/plan-view.js";
export { TypeView } from "@/components/ui/type-view.js";
export { SqlEditor } from "@/features/editor/sql-editor.js";
export type { SqlEditorProps } from "@/features/editor/sql-editor.js";
export { FlowView } from "@/features/flow/flow-view.js";
export type { FlowViewProps } from "@/features/flow/flow-view.js";
export { namespaceOf } from "@/utils/completion.js";
export { flowEdges, flowNodes } from "@/utils/flow-graph.js";
export { autoLayout as flowLayout } from "@/utils/flow-layout.js";
export { formatType, rowNoteOf, tsUnion, typesSnippet } from "@/utils/inferred-types.js";
export { aliasesOf, namedAt } from "@/utils/names.js";
export type { Named } from "@/utils/names.js";
export {
  bindValues,
  defaultParamInput,
  paramInputsOf,
  paramKey,
  parseParamInput,
} from "@/utils/params.js";
export type { TextRange } from "@/utils/text-range.js";
export type { EditorTable } from "./types.js";

// The ER diagram as React components: the canvas Studio draws (React Flow), its cards and edges,
// and the browser-side export. Styled with Tailwind CSS v4 utilities and HeroUI: the host's
// stylesheet adds `@import 'er-chart-react/tailwind.css';` after Tailwind and HeroUI's own.
//
// `SchemaCanvas` holds the state; every other component is pure, drawn from its props alone.
export { EnumNode } from "./components/enum-node.js";
export { ModelNode } from "./components/model-node.js";
export { SchemaList } from "./components/schema-list.js";
export type { SchemaListProps } from "./components/schema-list.js";
export { DiagramToolbar } from "./components/ui/diagram-toolbar.js";
export type { DiagramToolbarProps } from "./components/ui/diagram-toolbar.js";
export { FieldIcon } from "./components/ui/field-icon.js";
export { RelationEdge } from "./components/ui/relation-edge.js";
export { RelationMarkers } from "./components/ui/relation-markers.js";
export { ViewSwitch } from "./components/ui/view-switch.js";
export { buildEdges, buildNodes, highlightOf } from "./features/diagram/graph.js";
export type { SchemaCanvasActions } from "./features/diagram/use-actions.js";
export { diagramPngBlob, diagramSvgBlob } from "./features/export/diagram-blob.js";
export { downloadBlob } from "./features/export/download.js";
export { SchemaCanvas } from "./features/schema-canvas/schema-canvas.js";
export type { SchemaCanvasProps } from "./features/schema-canvas/schema-canvas.js";
export type { ViewSetting } from "./features/schema-canvas/view.js";
export { canvasVariables } from "./features/theme/canvas-variables.js";
export type * from "./types.js";
// The schema a canvas is handed, the layout it starts from, and the colours it is drawn in.
export { autoLayout, positionsFor } from "./features/engine/engine.js";
// Also at `er-chart-react/labels`, which does not load the engine.
export { fieldDetail, fieldTypeLabel } from "./features/labels/labels.js";
export { PALETTES, resolvePalette } from "./features/theme/index.js";
export type { Theme } from "./features/theme/index.js";
export type * from "./schema.js";

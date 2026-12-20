// The schema as a diagram: React Flow's canvas, the cards and edges drawn on it, and every hook
// that keeps them — the cards, the routed wires, the fit, the focus and the toolbar's actions.
import {
  Background,
  BackgroundVariant,
  ControlButton,
  Controls,
  MiniMap,
  Panel,
  ReactFlow,
  ReactFlowProvider,
} from "@xyflow/react";
import type { OnSelectionChangeParams } from "@xyflow/react";
import { useCallback, useId, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { LuMaximize } from "react-icons/lu";

import { EnumNode } from "../../components/enum-node.js";
import { ModelNode } from "../../components/model-node.js";
import { RelationEdge } from "../../components/ui/relation-edge.js";
import { RelationMarkers } from "../../components/ui/relation-markers.js";
import type { DiagramTheme, LayoutPositions, Palette, WireStyle } from "../../schema.js";
import type {
  CanvasSchema,
  DiagramNodeRef,
  DiagramNodeType,
  SchemaHighlight,
} from "../../types.js";
import { GRID } from "../engine/engine.js";
import { resolvePalette } from "../theme/index.js";
import { highlightEdges, markerPrefixFor, positionsOf, withGeometry } from "./graph.js";
import { useActions } from "./use-actions.js";
import type { SchemaCanvasActions } from "./use-actions.js";
import { useCards } from "./use-cards.js";
import { useDiagramGeometry } from "./use-diagram-geometry.js";
import { useFit } from "./use-fit.js";
import { useFocus } from "./use-focus.js";

const NODE_TYPES = { model: ModelNode, enum: EnumNode } as const;
const EDGE_TYPES = { relation: RelationEdge } as const;
// The controls and the minimap, framed like the cards.
const CHROME = "overflow-hidden rounded-lg border border-(--erk-line-strong)";
// The minimap gives a narrow canvas (below 32rem) nothing it can spare the room for.
const MINIMAP = `${CHROME} @max-lg:hidden`;
// Every card sits on the dotted grid, and a dragged one lands on it too: the layout and the
// export measure everything in whole steps of it.
const SNAP_GRID: [number, number] = [GRID, GRID];

/** What <SchemaCanvas> hands the diagram, its defaults filled in. */
export type DiagramCanvasProps = {
  readonly schema: CanvasSchema;
  readonly positions: LayoutPositions;
  readonly onPositionsChange: ((positions: LayoutPositions) => void) | undefined;
  readonly theme: DiagramTheme;
  readonly wireStyle: WireStyle;
  readonly palette: Partial<Palette>;
  readonly focus: string | null;
  readonly selected: string | null;
  readonly touched: SchemaHighlight | null;
  readonly onOpenNode: ((node: DiagramNodeRef) => void) | undefined;
  readonly toolbar: ((actions: SchemaCanvasActions) => ReactNode) | null;
  readonly fileName: string;
  readonly onExportError: (error: unknown) => void;
  readonly minimap: boolean;
  readonly controls: boolean;
  /** The list / diagram switch, top left; null where it is not offered. */
  readonly viewSwitch: ReactNode;
};

/** Where the state lives: every hook of the canvas, and the pure components they feed. */
function Canvas(props: DiagramCanvasProps) {
  const { schema, theme, wireStyle, onPositionsChange } = props;
  const palette = useMemo(() => resolvePalette(theme, props.palette), [theme, props.palette]);
  // Marker ids are global to the page: each canvas names its own, so two canvases side by side (a
  // light one and a dark one) do not draw each other's.
  const markerPrefix = markerPrefixFor(useId());
  const cards = useCards(
    schema,
    props.positions,
    props.touched,
    props.onOpenNode ?? null,
    markerPrefix,
  );
  const { nodes, edges } = cards;
  const [picked, setPicked] = useState<readonly string[]>([]);
  useFocus(props.focus, props.selected);
  // Routed once for the whole canvas: an edge cannot place its caption clear of the others
  // without knowing where they went. Each edge is then handed its own wire.
  const geometry = useDiagramGeometry(edges, wireStyle);
  const { requestFit } = useFit(geometry, edges.length);
  // The controls' fit button frames what is drawn, captions and all, as Auto layout does. React
  // Flow's own is hidden: it frames the cards alone, and runs before any `onFitView` could widen
  // the frame, late enough to undo it.
  const fitAll = useCallback(() => {
    requestFit(false);
  }, [requestFit]);
  const actions = useActions({
    schema,
    nodes,
    setNodes: cards.setNodes,
    theme,
    wireStyle,
    palette: props.palette,
    fileName: props.fileName,
    onPositionsChange,
    onExportError: props.onExportError,
    requestFit,
  });
  // The cards dragged are reported where React Flow let go of them: the nodes of this render can
  // be a frame behind the drop.
  const onDragStop = useCallback(
    (_event: unknown, _node: unknown, dragged: readonly DiagramNodeType[]) => {
      onPositionsChange?.({ ...positionsOf(nodes), ...positionsOf(dragged) });
    },
    [nodes, onPositionsChange],
  );
  const onSelectionChange = useCallback((params: OnSelectionChangeParams) => {
    setPicked(params.nodes.map((node) => node.id));
  }, []);
  const drawn = useMemo(
    () => withGeometry(highlightEdges(edges, picked), geometry, wireStyle),
    [edges, picked, geometry, wireStyle],
  );
  return (
    <>
      <RelationMarkers prefix={markerPrefix} />
      <ReactFlow
        nodes={nodes}
        edges={drawn}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        onNodesChange={cards.onNodesChange}
        onEdgesChange={cards.onEdgesChange}
        onNodeDragStop={onDragStop}
        onSelectionChange={onSelectionChange}
        nodesConnectable={false}
        snapToGrid
        snapGrid={SNAP_GRID}
        minZoom={0.1}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        colorMode={theme}
      >
        <Background variant={BackgroundVariant.Dots} gap={GRID} size={1.2} color={palette.dots} />
        {props.controls ? (
          <Controls
            showInteractive={false}
            showFitView={false}
            position="bottom-left"
            className={CHROME}
          >
            <ControlButton title="Fit View" aria-label="Fit View" onClick={fitAll}>
              <LuMaximize aria-hidden="true" />
            </ControlButton>
          </Controls>
        ) : null}
        {props.minimap ? (
          <MiniMap
            pannable
            zoomable
            position="bottom-right"
            nodeColor={palette.lineStrong}
            className={MINIMAP}
          />
        ) : null}
        {props.viewSwitch === null ? null : <Panel position="top-left">{props.viewSwitch}</Panel>}
        {props.toolbar === null ? null : (
          <Panel position="top-right">{props.toolbar(actions)}</Panel>
        )}
      </ReactFlow>
    </>
  );
}

/** The diagram, in a React Flow provider of its own. */
export function DiagramCanvas(props: DiagramCanvasProps): ReactNode {
  return (
    <ReactFlowProvider>
      <Canvas {...props} />
    </ReactFlowProvider>
  );
}

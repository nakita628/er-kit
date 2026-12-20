import { useEdgesState, useNodesState } from "@xyflow/react";
import type { Edge, OnEdgesChange, OnNodesChange } from "@xyflow/react";
import { useEffect, useEffectEvent, useMemo, useState } from "react";

import type { LayoutPositions } from "../../schema.js";
import type { CanvasSchema, DiagramNodeType, OpenNode, SchemaHighlight } from "../../types.js";
import { positionsFor } from "../engine/engine.js";
import { buildEdges, buildNodes, paintNodes, positionsOf } from "./graph.js";

const NO_EDGES: Edge[] = [];

export type CanvasCards = {
  readonly nodes: DiagramNodeType[];
  readonly setNodes: (nodes: DiagramNodeType[]) => void;
  readonly onNodesChange: OnNodesChange<DiagramNodeType>;
  readonly edges: Edge[];
  readonly onEdgesChange: OnEdgesChange;
};

/** What the cards are built from, taken when the schema's structure last changed. */
type Snapshot = {
  readonly structure: string;
  readonly schema: CanvasSchema;
  readonly positions: LayoutPositions;
};

/**
 * The cards and edges of the canvas. Built again only when the schema's structure changes — a
 * host that re-renders on every keystroke hands in a new schema object every time. A card already
 * on the canvas keeps where it is, a card the canvas has not drawn yet goes where `positions` puts
 * it, and only a card neither places is laid out automatically: laid out again on every edit, an
 * added card would wander until someone dragged it. A statement's highlight and the open callback
 * are painted onto the cards there are, so neither ever moves a card.
 *
 * Pass `onOpen` as a stable callback (`useCallback`): a new one repaints every card.
 */
export function useCards(
  schema: CanvasSchema,
  positions: LayoutPositions,
  touched: SchemaHighlight | null,
  onOpen: OpenNode,
  markerPrefix: string,
): CanvasCards {
  const [nodes, setNodes, onNodesChange] = useNodesState<DiagramNodeType>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState(NO_EDGES);
  const structure = useMemo(() => JSON.stringify(schema), [schema]);
  // Kept the way React keeps a value from an earlier render: replaced only when the structure is.
  const [snapshot, setSnapshot] = useState<Snapshot>({ structure, schema, positions });
  if (snapshot.structure !== structure) setSnapshot({ structure, schema, positions });
  // The highlight and the open button as they are now, for the cards just built; the effect below
  // paints them onto the cards there are whenever either changes.
  const painting = useEffectEvent(() => ({ touched, onOpen }));
  useEffect(() => {
    const paint = painting();
    setNodes((current) =>
      paintNodes(
        buildNodes(
          snapshot.schema,
          positionsFor(snapshot.schema, { ...snapshot.positions, ...positionsOf(current) }),
        ),
        paint.touched,
        paint.onOpen,
      ),
    );
    setEdges([...buildEdges(snapshot.schema, markerPrefix)]);
  }, [snapshot, markerPrefix, setNodes, setEdges]);
  useEffect(() => {
    setNodes((current) => paintNodes(current, touched, onOpen));
  }, [touched, onOpen, setNodes]);
  return { nodes, setNodes, onNodesChange, edges, onEdgesChange };
}

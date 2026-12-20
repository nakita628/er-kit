// A statement's data-flow graph as React Flow draws it: a node per relation or clause, an edge per
// flow, the edges of the picked node picked out and the rest stepped back. Pure.
import type { GraphEdge, GraphNode } from "er-sql";
import type { Edge, Node } from "@xyflow/react";

type Position = { readonly x: number; readonly y: number };

const LABEL_PADDING: [number, number] = [4, 2];

/** The nodes, each where the layout put it. */
export function flowNodes(
  nodes: readonly GraphNode[],
  positions: Readonly<Record<string, Position>>,
): Node<{ readonly node: GraphNode }, "flow">[] {
  return nodes.map((node) => ({
    id: node.id,
    type: "flow",
    position: positions[node.id] ?? { x: 0, y: 0 },
    data: { node },
  }));
}

/**
 * How an edge is drawn: a flow solid, a lookup (a subquery feeding a clause) dashed; the edges of
 * the picked node in the accent, the others faded. Set as the path's own style, which React Flow's
 * stylesheet cannot override.
 */
function edgeStyle(kind: GraphEdge["kind"], touched: boolean | null) {
  return {
    stroke: touched === true ? "var(--erk-accent)" : "var(--erk-edge)",
    strokeWidth: touched === true ? 2 : 1.6,
    ...(kind === "lookup" ? { strokeDasharray: "4 4" } : {}),
    ...(touched === false ? { opacity: 0.25 } : {}),
  };
}

/** The edges, those of `selected` picked out when a node is picked. */
export function flowEdges(edges: readonly GraphEdge[], selected: string | null): Edge[] {
  return edges.map((edge) => {
    const touched = selected === null ? null : edge.source === selected || edge.target === selected;
    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      type: "smoothstep",
      style: edgeStyle(edge.kind, touched),
      ...(edge.label === null
        ? {}
        : {
            label: edge.label,
            labelStyle: {
              fill: "var(--erk-muted)",
              fontFamily: "var(--erk-font-mono)",
              fontSize: 9.5,
            },
            labelBgStyle: { fill: "var(--erk-surface)" },
            labelBgPadding: LABEL_PADDING,
            labelBgBorderRadius: 3,
          }),
    };
  });
}

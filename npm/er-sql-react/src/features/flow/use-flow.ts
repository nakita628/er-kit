import type { GraphEdge, GraphNode } from "er-sql";
import {
  useEdgesState,
  useNodesInitialized,
  useNodesState,
  useReactFlow,
  useStore,
} from "@xyflow/react";
import type { Edge, Node, OnEdgesChange, OnNodesChange } from "@xyflow/react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { flowEdges, flowNodes } from "@/utils/flow-graph.js";
import { autoLayout } from "@/utils/flow-layout.js";

type FlowNode = Node<{ readonly node: GraphNode }, "flow">;

const NO_NODES: FlowNode[] = [];
const NO_EDGES: Edge[] = [];
const FIT = { padding: 0.15, duration: 300 } as const;

async function settle(run: () => Promise<unknown>) {
  try {
    await run();
  } catch {
    // Nothing to fit yet.
  }
}

export type Flow = {
  readonly nodes: FlowNode[];
  readonly edges: Edge[];
  readonly onNodesChange: OnNodesChange<FlowNode>;
  readonly onEdgesChange: OnEdgesChange;
  readonly relayout: () => void;
};

/**
 * The nodes and edges of a statement's graph. Built again only when the graph changed — a
 * re-analysis with the same result keeps the places someone dragged nodes to — and fitted to the
 * view once React Flow has measured them, rather than after a guessed delay.
 */
export function useFlow(
  graphNodes: readonly GraphNode[],
  graphEdges: readonly GraphEdge[],
  selected: string | null,
): Flow {
  const [nodes, setNodes, onNodesChange] = useNodesState(NO_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState(NO_EDGES);
  const { fitView } = useReactFlow();
  const measured = useNodesInitialized();
  const structure = useMemo(
    () => JSON.stringify({ graphNodes, graphEdges }),
    [graphNodes, graphEdges],
  );
  // Kept the way React keeps a value from an earlier render: replaced only when the graph is.
  // A fit is asked for with every graph built, and with every Auto layout.
  const [built, setBuilt] = useState({ structure, graphNodes, graphEdges });
  const [fitAsked, setFitAsked] = useState(0);
  const [fitDone, setFitDone] = useState(-1);
  if (built.structure !== structure) {
    setBuilt({ structure, graphNodes, graphEdges });
    setFitAsked((count) => count + 1);
  }
  useEffect(() => {
    setNodes(flowNodes(built.graphNodes, autoLayout(built.graphNodes, built.graphEdges)));
    setEdges(flowEdges(built.graphEdges, null));
  }, [built, setNodes, setEdges]);
  // A fit falls due in the render where the nodes React Flow holds are the ones just built, and
  // measured: until its store has taken them, the nodes it reports measured are the old ones.
  const held = useStore((state) => state.nodes.map((node) => node.id).join("\n"));
  const wanted = useMemo(() => built.graphNodes.map((node) => node.id).join("\n"), [built]);
  const [due, setDue] = useState<number | null>(null);
  if (measured && held === wanted && fitAsked !== fitDone) {
    setFitDone(fitAsked);
    setDue(fitAsked);
  }
  useEffect(() => {
    if (due === null) return;
    void settle(() => fitView(FIT));
  }, [due, fitView]);
  const relayout = useCallback(() => {
    const positions = autoLayout(built.graphNodes, built.graphEdges);
    setNodes((current) =>
      current.map((node) => ({ ...node, position: positions[node.id] ?? node.position })),
    );
    setFitAsked((count) => count + 1);
  }, [built, setNodes]);
  const shown = useMemo(() => {
    const styled = flowEdges(built.graphEdges, selected);
    return edges.map((edge) => styled.find((candidate) => candidate.id === edge.id) ?? edge);
  }, [edges, built, selected]);
  return { nodes, edges: shown, onNodesChange, onEdgesChange, relayout };
}

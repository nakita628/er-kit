import type { GraphEdge, GraphNode } from "er-sql";
import { Button } from "@heroui/react";
import {
  Background,
  BackgroundVariant,
  Controls,
  Panel,
  ReactFlow,
  ReactFlowProvider,
} from "@xyflow/react";
import type { OnSelectionChangeParams } from "@xyflow/react";
import { useCallback, useMemo } from "react";
import type { ReactNode } from "react";
import { LuLayoutGrid } from "react-icons/lu";

import { FlowNode } from "@/components/ui/flow-node.js";
import { resolvePalette, themeVariables } from "@/utils/theme/index.js";
import type { Palette, Theme } from "@/utils/theme/index.js";
import { reactFlowVariables } from "@/utils/theme/react-flow.js";

import { useFlow } from "./use-flow.js";

const NODE_TYPES = { flow: FlowNode } as const;
const NO_PALETTE: Partial<Palette> = {};

export type FlowViewProps = {
  readonly nodes: readonly GraphNode[];
  readonly edges: readonly GraphEdge[];
  /** The picked node: its edges are picked out, and the host can mark its clause in the editor. */
  readonly selected: string | null;
  readonly onSelect: (id: string | null) => void;
  readonly theme?: Theme;
  readonly palette?: Partial<Palette>;
  readonly className?: string;
};

function Canvas({
  nodes: graphNodes,
  edges: graphEdges,
  selected,
  onSelect,
  palette,
  theme,
}: Required<Omit<FlowViewProps, "className">>) {
  const flow = useFlow(graphNodes, graphEdges, selected);
  const onSelectionChange = useCallback(
    (params: OnSelectionChangeParams) => {
      onSelect(params.nodes[0]?.id ?? null);
    },
    [onSelect],
  );
  const dots = resolvePalette(theme, palette).dots;
  return (
    <ReactFlow
      nodes={flow.nodes}
      edges={flow.edges}
      nodeTypes={NODE_TYPES}
      onNodesChange={flow.onNodesChange}
      onEdgesChange={flow.onEdgesChange}
      onSelectionChange={onSelectionChange}
      nodesConnectable={false}
      minZoom={0.15}
      maxZoom={2}
      proOptions={{ hideAttribution: true }}
      colorMode={theme}
    >
      <Background variant={BackgroundVariant.Dots} gap={20} size={1.2} color={dots} />
      <Controls
        showInteractive={false}
        position="bottom-left"
        className="overflow-hidden rounded-lg border border-(--erk-line-strong)"
      />
      <Panel position="top-right">
        <Button variant="outline" size="sm" onPress={flow.relayout}>
          <LuLayoutGrid size={15} aria-hidden="true" />
          <span className="@max-md:sr-only">Auto layout</span>
        </Button>
      </Panel>
    </ReactFlow>
  );
}

/**
 * The data-flow graph of one statement: the relations it reads on the left, each clause that
 * changes the rows after them, the result on the right; a subquery feeds the clause it sits in
 * with a dashed edge. Fills its parent; give it a height.
 */
export function FlowView({
  className = "",
  theme = "light",
  palette = NO_PALETTE,
  ...props
}: FlowViewProps): ReactNode {
  const variables = useMemo(() => {
    const resolved = resolvePalette(theme, palette);
    return { ...themeVariables(resolved), ...reactFlowVariables(resolved) };
  }, [theme, palette]);
  return (
    <div
      className={`@container relative size-full min-h-0 bg-(--erk-canvas) text-(--erk-ink) ${className}`.trimEnd()}
      style={variables}
    >
      {props.nodes.length === 0 ? (
        <p className="m-0 p-6 text-[13px] text-(--erk-muted)">
          Nothing to draw: type a SELECT, INSERT, UPDATE or DELETE.
        </p>
      ) : (
        <ReactFlowProvider>
          <Canvas {...props} theme={theme} palette={palette} />
        </ReactFlowProvider>
      )}
    </div>
  );
}

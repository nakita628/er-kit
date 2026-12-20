// Where each node of a statement's data-flow graph sits: left-to-right layers, the sources on the
// left and the result on the right, each node as tall as the lines it shows. Pure.
import { graphlib, layout } from "@dagrejs/dagre";

export const NODE_WIDTH = 240;
export const NODE_HEADER_HEIGHT = 34;
export const NODE_LINE_HEIGHT = 18;
export const NODE_PADDING = 10;
export const MAX_LINES = 8;

/** What the layout reads of a node: its kind, and what it lists. */
export type LaidOutNode = {
  readonly kind: string;
  readonly columns: readonly { readonly name: string }[];
  readonly details: readonly string[];
};

/** The lines a node shows under its caption: its columns for a relation, its details otherwise. */
export function nodeLines(node: LaidOutNode): readonly string[] {
  const lines =
    node.kind === "table" || node.kind === "cte" || node.kind === "subquery"
      ? node.columns.map((column) => column.name)
      : node.details;
  return lines.length > MAX_LINES
    ? [...lines.slice(0, MAX_LINES - 1), `… ${lines.length - MAX_LINES + 1} more`]
    : lines;
}

export function nodeHeight(node: LaidOutNode): number {
  const lines = nodeLines(node).length;
  return NODE_HEADER_HEIGHT + (lines === 0 ? 0 : lines * NODE_LINE_HEIGHT + NODE_PADDING);
}

/** What dagre hands back for a node, checked rather than trusted: its centre. */
function isCentre(value: unknown): value is { readonly x: number; readonly y: number } {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof Reflect.get(value, "x") === "number" &&
    typeof Reflect.get(value, "y") === "number"
  );
}

/** Left-to-right layers: sources on the left, the result on the right. */
export function autoLayout(
  nodes: readonly (LaidOutNode & { readonly id: string })[],
  edges: readonly { readonly source: string; readonly target: string }[],
): Readonly<Record<string, { readonly x: number; readonly y: number }>> {
  const graph = new graphlib.Graph();
  graph.setGraph({ rankdir: "LR", nodesep: 28, ranksep: 70, marginx: 24, marginy: 24 });
  graph.setDefaultEdgeLabel(() => ({}));
  for (const node of nodes) graph.setNode(node.id, { width: NODE_WIDTH, height: nodeHeight(node) });
  const ids = new Set(nodes.map((node) => node.id));
  for (const edge of edges) {
    if (ids.has(edge.source) && ids.has(edge.target)) graph.setEdge(edge.source, edge.target);
  }
  layout(graph);
  return Object.fromEntries(
    nodes.map((node) => {
      const centre: unknown = graph.node(node.id);
      return [
        node.id,
        isCentre(centre)
          ? { x: centre.x - NODE_WIDTH / 2, y: centre.y - nodeHeight(node) / 2 }
          : { x: 0, y: 0 },
      ];
    }),
  );
}

/**
 * Lines with a key each, from what they say: a line that repeats takes the count of the times it
 * came before (`a`, `a~1`), so every key is stable for as long as the lines are.
 */
export function keyedLines(
  lines: readonly string[],
): { readonly line: string; readonly key: string }[] {
  const seen = new Map<string, number>();
  return lines.map((line) => {
    const count = seen.get(line) ?? 0;
    seen.set(line, count + 1);
    return { line, key: count === 0 ? line : `${line}~${count}` };
  });
}

import type { GraphEdge } from "er-sql";
import { describe, expect, test } from "vite-plus/test";

import { flowEdges, flowNodes } from "./flow-graph.js";

const EDGES: readonly GraphEdge[] = [
  { id: "a->b", source: "a", target: "b", label: null, kind: "flow" },
  { id: "c->b", source: "c", target: "b", label: "lookup", kind: "lookup" },
  { id: "b->d", source: "b", target: "d", label: null, kind: "flow" },
];

describe("flowEdges", () => {
  test("draws a flow solid and a lookup dashed", () => {
    expect(flowEdges(EDGES, null).map((edge) => edge.style?.strokeDasharray)).toStrictEqual([
      undefined,
      "4 4",
      undefined,
    ]);
  });

  test("picks out the edges of the picked node and fades the rest", () => {
    expect(
      flowEdges(EDGES, "d").map((edge) => [edge.id, edge.style?.stroke, edge.style?.opacity]),
    ).toStrictEqual([
      ["a->b", "var(--erk-edge)", 0.25],
      ["c->b", "var(--erk-edge)", 0.25],
      ["b->d", "var(--erk-accent)", undefined],
    ]);
  });

  test("writes an edge’s label on it, and nothing on an edge without one", () => {
    expect(flowEdges(EDGES, null).map((edge) => edge.label)).toStrictEqual([
      undefined,
      "lookup",
      undefined,
    ]);
  });
});

describe("flowNodes", () => {
  test("places each node where the layout put it, at the origin when it put it nowhere", () => {
    const node = {
      id: "a",
      kind: "table" as const,
      label: "t",
      details: [],
      range: null,
      scope: "main",
      columns: [],
    };
    expect(
      flowNodes([node, { ...node, id: "b" }], { a: { x: 4, y: 8 } }).map((n) => n.position),
    ).toStrictEqual([
      { x: 4, y: 8 },
      { x: 0, y: 0 },
    ]);
  });
});

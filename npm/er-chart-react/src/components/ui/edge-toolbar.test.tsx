import { Position, ReactFlowProvider } from "@xyflow/react";
import type { EdgeProps } from "@xyflow/react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vite-plus/test";

import type { EdgeGeometry, RelationEdgeType } from "../../types.js";
import { DiagramToolbar } from "./diagram-toolbar.js";
import { RelationEdge } from "./relation-edge.js";

function render(element: ReactNode) {
  return renderToStaticMarkup(<ReactFlowProvider>{element}</ReactFlowProvider>);
}

function edge(data: RelationEdgeType["data"]) {
  const props = {
    id: "User.id->Post.authorId",
    source: "User",
    target: "Post",
    sourceX: 0,
    sourceY: 0,
    targetX: 400,
    targetY: 200,
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
    markerStart: "url(#erk-one)",
    markerEnd: "url(#erk-zero-many)",
    data,
  } as EdgeProps<RelationEdgeType>;
  return render(
    <svg>
      <RelationEdge {...props} />
    </svg>,
  );
}

describe("RelationEdge", () => {
  const geometry: EdgeGeometry = {
    points: [
      { x: 0, y: 0 },
      { x: 400, y: 0 },
    ],
    path: "M0 0 L400 0",
    caption: { x: 200, y: 0 },
    captionBox: { x: 170, y: -8, width: 60, height: 16 },
  };

  test("draws the wire the geometry pass routed", () => {
    expect(
      edge({
        kind: "inferred",
        caption: [],
        geometry,
      }),
    ).toContain('d="M0 0 L400 0"');
  });

  test("draws React Flow's own path until the cards are measured", () => {
    const html = edge({ kind: "inferred", caption: [], geometry: null });
    expect([html.includes('d="M0 0 L400 0"'), html.includes('d="M')]).toStrictEqual([false, true]);
  });

  test("dashes a relation no foreign key backs, and keeps both crow’s feet on it", () => {
    const html = edge({ kind: "annotated", caption: [], geometry });
    expect([
      html.includes("[stroke-dasharray:5_4]"),
      html.includes('marker-start="url(#erk-one)"'),
      html.includes('marker-end="url(#erk-zero-many)"'),
    ]).toStrictEqual([true, true, true]);
  });
});

describe("DiagramToolbar", () => {
  function toolbar(isEmpty: boolean, isExporting: boolean) {
    return render(
      <DiagramToolbar
        onExportPng={() => undefined}
        onExportSvg={() => undefined}
        onRelayout={() => undefined}
        isEmpty={isEmpty}
        isExporting={isExporting}
      />,
    );
  }

  /** How many of the toolbar's buttons are disabled. */
  function disabled(html: string) {
    return (html.match(/<button[^>]*\sdisabled=""/gu) ?? []).length;
  }

  test("offers both downloads and Auto layout", () => {
    const html = toolbar(false, false);
    expect([
      html.includes("PNG"),
      html.includes("SVG"),
      html.includes("Auto layout"),
    ]).toStrictEqual([true, true, true]);
  });

  test("offers no download while the canvas is empty, but still lays it out", () => {
    expect([disabled(toolbar(false, false)), disabled(toolbar(true, false))]).toStrictEqual([0, 2]);
  });

  test("holds the PNG button while a PNG is being drawn", () => {
    expect(disabled(toolbar(false, true))).toBe(1);
  });
});

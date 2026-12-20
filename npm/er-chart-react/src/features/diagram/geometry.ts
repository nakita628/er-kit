// Where the wires of the canvas run: the cards as React Flow measured them, handed to the pass the
// exported drawing makes (`layoutWires`), so the canvas and the download agree. Every step is a
// pure function here; `use-diagram-geometry.ts` only reads React Flow's store, keeps what was
// routed last, and calls these.
import type { Edge } from "@xyflow/react";

import type { Box, Point, WireStyle } from "../../schema.js";
import type { EdgeGeometry } from "../../types.js";
import { layoutWires, polylinePath } from "../engine/engine.js";

export type DiagramGeometry = ReadonlyMap<string, EdgeGeometry>;

/** A card as the geometry pass sees it: where it sits, and where each of its handles is. */
export type GeometryCard = {
  readonly box: Box;
  readonly source: ReadonlyMap<string, Point>;
  readonly target: ReadonlyMap<string, Point>;
};

/** An edge as the geometry pass sees it: which handles it joins, and what it says along the way. */
export type GeometryEdge = {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly sourceHandle: string | null;
  readonly targetHandle: string | null;
  readonly caption: readonly string[];
};

/** A handle as React Flow measured it, relative to its card. */
type MeasuredHandle = {
  readonly id?: string | null;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

/**
 * What the geometry pass reads of a node React Flow has measured: where it sits, how big it is, and
 * where its handles are. React Flow's `InternalNode` is one; a test can write one out.
 */
export type MeasuredNode = {
  readonly internals: {
    readonly positionAbsolute: Point;
    readonly handleBounds?: {
      readonly source?: readonly MeasuredHandle[] | null;
      readonly target?: readonly MeasuredHandle[] | null;
    };
  };
  readonly measured: { readonly width?: number; readonly height?: number };
};

/** The cards as measured, whether every card is, and all of it as one comparable string. */
export type MeasuredCards = {
  readonly cards: ReadonlyMap<string, GeometryCard>;
  readonly complete: boolean;
  readonly signature: string;
};

export const EMPTY_GEOMETRY: DiagramGeometry = new Map();

/** Nothing measured yet. */
export const NOTHING_MEASURED: MeasuredCards = { cards: new Map(), complete: false, signature: "" };

const NONE_MOVING: ReadonlySet<string> = new Set();

function center(box: Box): Point {
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/**
 * Lays every edge out with the pass the exported drawing makes (`layoutWires`), so the canvas and
 * the download agree.
 *
 * An edge whose ends are not both on a card that has been measured is left out; the edge draws
 * React Flow's own path until the next pass has it.
 */
export function diagramGeometry(
  edges: readonly GeometryEdge[],
  cards: ReadonlyMap<string, GeometryCard>,
  wireStyle: WireStyle = "curved",
): DiagramGeometry {
  const anchored = edges.flatMap((edge) => {
    const source = cards.get(edge.source)?.source.get(edge.sourceHandle ?? "");
    const target = cards.get(edge.target)?.target.get(edge.targetHandle ?? "");
    if (source === undefined || target === undefined) return [];
    return [
      { id: edge.id, source, target, loops: edge.source === edge.target, caption: edge.caption },
    ];
  });
  const wired = layoutWires(
    anchored,
    [...cards.values()].map((card) => card.box),
    wireStyle,
  );
  return new Map(
    // The wires come back in the order they went in.
    wired.map(({ points, caption, path }, index) => [
      anchored[index]?.id ?? "",
      {
        points,
        // A curved wire comes with its own path; any other is the polyline through its corners.
        path: path ?? polylinePath(points),
        caption: caption === null ? null : center(caption),
        captionBox: caption,
      },
    ]),
  );
}

/**
 * Where every handle of a node meets its card, keyed by handle id, in flow coordinates: level with
 * the middle of the handle, on the edge of the card it sits on. React Flow measures a handle a
 * pixel or so inside the card, and a wire that starts there would be routed as if the card ended
 * short of where it does — no longer the wire the exported drawing draws from the same schema.
 */
function handlePoints(node: MeasuredNode, box: Box, type: "source" | "target") {
  return new Map(
    (node.internals.handleBounds?.[type] ?? []).map((handle) => {
      const middle = box.x + handle.x + handle.width / 2;
      return [
        handle.id ?? "",
        {
          x: middle < box.x + box.width / 2 ? box.x : box.x + box.width,
          y: box.y + handle.y + handle.height / 2,
        },
      ];
    }),
  );
}

/** A measured node as the geometry pass sees it: its box, and where each handle meets it. */
export function geometryCard(node: MeasuredNode): GeometryCard {
  const box = {
    x: node.internals.positionAbsolute.x,
    y: node.internals.positionAbsolute.y,
    width: node.measured.width ?? 0,
    height: node.measured.height ?? 0,
  };
  return {
    box,
    source: handlePoints(node, box, "source"),
    target: handlePoints(node, box, "target"),
  };
}

/** The caption an edge carries; `Edge['data']` is loosely typed, so its lines are read back. */
function captionOf(edge: Pick<Edge, "data">): readonly string[] {
  const caption: unknown = edge.data?.["caption"];
  return Array.isArray(caption) ? caption.filter((line) => typeof line === "string") : [];
}

function handleSignature(handles: ReadonlyMap<string, Point>) {
  return [...handles].map(([id, point]) => `${id}@${point.x},${point.y}`).join(";");
}

/** Everything the geometry pass reads of the cards, as one string: the same string, the same wires. */
function cardsSignature(cards: ReadonlyMap<string, GeometryCard>): string {
  return [...cards]
    .map(
      ([id, { box, source, target }]) =>
        `${id}:${box.x},${box.y},${box.width},${box.height}:${handleSignature(source)}:${handleSignature(target)}`,
    )
    .join("\n");
}

/** The cards being dragged; the same empty set while none is, so a memo keyed on it holds. */
export function movingIds(
  nodes: readonly { readonly id: string; readonly dragging?: boolean }[],
): ReadonlySet<string> {
  const ids = nodes.filter((node) => node.dragging === true).map((node) => node.id);
  return ids.length === 0 ? NONE_MOVING : new Set(ids);
}

/**
 * The cards of `ids` React Flow has measured. A card it has not measured yet is left out, and
 * `complete` says so: the wires are routed once every card is there to route around.
 */
export function measureCards(
  ids: readonly string[],
  lookup: ReadonlyMap<string, MeasuredNode>,
): MeasuredCards {
  const cards = new Map(
    ids.flatMap((id) => {
      const node = lookup.get(id);
      return node === undefined ? [] : [[id, geometryCard(node)] as const];
    }),
  );
  return { cards, complete: cards.size === ids.length, signature: cardsSignature(cards) };
}

/** Whether two measures would route the same wires: no card moved, grew or was measured anew. */
export function sameMeasure(a: MeasuredCards, b: MeasuredCards): boolean {
  return a.signature === b.signature && a.complete === b.complete;
}

/** React Flow's edges as the geometry pass reads them. */
export function geometryEdges(
  edges: readonly Pick<
    Edge,
    "id" | "source" | "target" | "sourceHandle" | "targetHandle" | "data"
  >[],
): GeometryEdge[] {
  return edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    sourceHandle: edge.sourceHandle ?? null,
    targetHandle: edge.targetHandle ?? null,
    caption: captionOf(edge),
  }));
}

/**
 * The wires for the cards as measured: null while a card is dragged (routing every wire on every
 * frame of a drag is what makes a large schema stutter), none until every card is measured.
 */
export function routeGeometry(
  edges: readonly GeometryEdge[],
  measured: Pick<MeasuredCards, "cards" | "complete">,
  moving: ReadonlySet<string>,
  wireStyle: WireStyle = "curved",
): DiagramGeometry | null {
  if (moving.size > 0) return null;
  if (!measured.complete) return EMPTY_GEOMETRY;
  return diagramGeometry(edges, measured.cards, wireStyle);
}

/**
 * What stands while cards are dragged: the wires last routed, of the edges that touch none of
 * them. The ones of a card that moves draw React Flow's own path, which follows the card for
 * nothing, until it is let go and everything is routed again.
 */
export function stillGeometry(
  settled: DiagramGeometry,
  edges: readonly Pick<Edge, "id" | "source" | "target">[],
  moving: ReadonlySet<string>,
): DiagramGeometry {
  const still = new Set(
    edges
      .filter((edge) => !moving.has(edge.source) && !moving.has(edge.target))
      .map((edge) => edge.id),
  );
  return new Map([...settled].filter(([id]) => still.has(id)));
}

/**
 * Everything the canvas draws, as one box: the cards, every wire's corners (a self relation loops
 * out past the right of its card), and every caption chip (one beside a loop sits beyond it). What
 * to fit the view to, so nothing drawn is cut off at the edge; null when there is nothing.
 */
export function diagramBounds(cards: readonly Box[], geometry: DiagramGeometry): Box | null {
  const wires = [...geometry.values()];
  const boxes = [
    ...cards,
    ...wires.flatMap((wire) => wire.points.map((point) => ({ ...point, width: 0, height: 0 }))),
    ...wires.flatMap((wire) => (wire.captionBox === null ? [] : [wire.captionBox])),
  ];
  if (boxes.length === 0) return null;
  const left = Math.min(...boxes.map((box) => box.x));
  const top = Math.min(...boxes.map((box) => box.y));
  const right = Math.max(...boxes.map((box) => box.x + box.width));
  const bottom = Math.max(...boxes.map((box) => box.y + box.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Where the view looks and how near: React Flow's viewport. */
export type ViewportState = { readonly x: number; readonly y: number; readonly zoom: number };

/**
 * Whether two views are the same one, to well under a pixel: a view the canvas fitted and then left
 * alone, as against one moved since, by any means.
 */
export function sameViewport(a: ViewportState, b: ViewportState): boolean {
  return Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5 && Math.abs(a.zoom - b.zoom) < 1e-3;
}

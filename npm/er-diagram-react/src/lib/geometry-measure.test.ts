import { describe, expect, test } from "vite-plus/test";

import {
  diagramBounds,
  EMPTY_GEOMETRY,
  geometryCard,
  geometryEdges,
  measureCards,
  movingIds,
  routeGeometry,
  sameMeasure,
  sameViewport,
  stillGeometry,
} from "./geometry.js";
import type { MeasuredNode } from "./geometry.js";
import { sourceHandle, targetHandle } from "./graph.js";

const HANDLE = 6;

/**
 * A card as React Flow measures one: at (x, y), 340 × 120, with a target handle a pixel inside
 * its left edge and a source handle a pixel inside its right, both level with the row at `row`.
 */
function measured(x: number, y: number, field = "id", row = 44): MeasuredNode {
  return {
    internals: {
      positionAbsolute: { x, y },
      handleBounds: {
        target: [{ id: targetHandle(field), x: -2, y: row - 3, width: HANDLE, height: HANDLE }],
        source: [{ id: sourceHandle(field), x: 336, y: row - 3, width: HANDLE, height: HANDLE }],
      },
    },
    measured: { width: 340, height: 120 },
  };
}

describe("geometryCard", () => {
  test("meets a handle on the edge of its card, level with the middle of the handle", () => {
    const card = geometryCard(measured(100, 200));
    expect({
      box: card.box,
      target: card.target.get(targetHandle("id")),
      source: card.source.get(sourceHandle("id")),
    }).toStrictEqual({
      box: { x: 100, y: 200, width: 340, height: 120 },
      target: { x: 100, y: 244 },
      source: { x: 440, y: 244 },
    });
  });

  test("reads a card React Flow has not sized yet as an empty box with no handles", () => {
    const card = geometryCard({ internals: { positionAbsolute: { x: 5, y: 6 } }, measured: {} });
    expect([card.box, card.source.size, card.target.size]).toStrictEqual([
      { x: 5, y: 6, width: 0, height: 0 },
      0,
      0,
    ]);
  });
});

describe("movingIds", () => {
  test("names the cards being dragged", () => {
    expect(
      movingIds([{ id: "User", dragging: true }, { id: "Post" }, { id: "Tag", dragging: false }]),
    ).toStrictEqual(new Set(["User"]));
  });

  test("hands back the very same empty set while nothing moves, so a memo keyed on it holds", () => {
    expect(movingIds([{ id: "User" }])).toBe(movingIds([{ id: "Post", dragging: false }]));
  });
});

describe("measureCards", () => {
  const lookup = new Map([
    ["User", measured(0, 0)],
    ["Post", measured(800, 0)],
  ]);

  test("is complete once every card is measured", () => {
    const cards = measureCards(["User", "Post"], lookup);
    expect([[...cards.cards.keys()], cards.complete]).toStrictEqual([["User", "Post"], true]);
  });

  test("leaves out a card not measured yet, and says it is not complete", () => {
    const cards = measureCards(["User", "Post", "Tag"], lookup);
    expect([[...cards.cards.keys()], cards.complete]).toStrictEqual([["User", "Post"], false]);
  });
});

describe("sameMeasure", () => {
  const before = measureCards(["User"], new Map([["User", measured(0, 0)]]));

  test("holds when nothing a wire depends on changed", () => {
    expect(sameMeasure(before, measureCards(["User"], new Map([["User", measured(0, 0)]])))).toBe(
      true,
    );
  });

  test.each([
    ["moved", measured(20, 0)],
    ["grew a row lower", measured(0, 0, "id", 66)],
  ])("breaks when a card %s", (_change, node) => {
    expect(sameMeasure(before, measureCards(["User"], new Map([["User", node]])))).toBe(false);
  });

  test("breaks when a card goes missing", () => {
    expect(sameMeasure(before, measureCards(["User"], new Map()))).toBe(false);
  });
});

describe("geometryEdges", () => {
  test("reads the handles and the caption lines, and nothing else, off an edge", () => {
    expect(
      geometryEdges([
        {
          id: "e",
          source: "User",
          target: "Post",
          sourceHandle: sourceHandle("id"),
          data: { caption: ["one to many", 7, "on delete cascade"] },
        },
      ]),
    ).toStrictEqual([
      {
        id: "e",
        source: "User",
        target: "Post",
        sourceHandle: sourceHandle("id"),
        targetHandle: null,
        caption: ["one to many", "on delete cascade"],
      },
    ]);
  });
});

describe("routeGeometry", () => {
  const edges = geometryEdges([
    {
      id: "User.id->Post.id",
      source: "User",
      target: "Post",
      sourceHandle: sourceHandle("id"),
      targetHandle: targetHandle("id"),
    },
  ]);
  const lookup = new Map([
    ["User", measured(0, 0)],
    ["Post", measured(800, 0)],
  ]);

  test("routes every wire once every card is measured", () => {
    const routed = routeGeometry(edges, measureCards(["User", "Post"], lookup), new Set());
    expect([...(routed?.keys() ?? [])]).toStrictEqual(["User.id->Post.id"]);
  });

  test("routes nothing until every card is measured", () => {
    expect(routeGeometry(edges, measureCards(["User", "Post", "Tag"], lookup), new Set())).toBe(
      EMPTY_GEOMETRY,
    );
  });

  test("does not route while a card is dragged", () => {
    expect(
      routeGeometry(edges, measureCards(["User", "Post"], lookup), new Set(["User"])),
    ).toBeNull();
  });
});

describe("stillGeometry", () => {
  const wire = { points: [], path: "M0 0", caption: null, captionBox: null };
  const settled = new Map([
    ["User->Post", wire],
    ["Post->Tag", wire],
    ["Tag->Tag", wire],
  ]);
  const edges = [
    { id: "User->Post", source: "User", target: "Post" },
    { id: "Post->Tag", source: "Post", target: "Tag" },
    { id: "Tag->Tag", source: "Tag", target: "Tag" },
  ];

  test("keeps the wires of the edges that touch no dragged card", () => {
    expect([...stillGeometry(settled, edges, new Set(["User"])).keys()]).toStrictEqual([
      "Post->Tag",
      "Tag->Tag",
    ]);
  });

  test("drops a wire at either end of a dragged card", () => {
    expect([...stillGeometry(settled, edges, new Set(["Post"])).keys()]).toStrictEqual([
      "Tag->Tag",
    ]);
  });

  test("drops the wire of an edge that is gone", () => {
    expect([...stillGeometry(settled, edges.slice(1), new Set()).keys()]).toStrictEqual([
      "Post->Tag",
      "Tag->Tag",
    ]);
  });
});

describe("diagramBounds", () => {
  const card = { x: 0, y: 0, width: 340, height: 120 };

  test("is nothing when there is nothing to draw", () => {
    expect(diagramBounds([], new Map())).toBeNull();
  });

  test("is the cards when no wire reaches past them", () => {
    expect(
      diagramBounds([card, { x: 800, y: 40, width: 340, height: 120 }], new Map()),
    ).toStrictEqual({ x: 0, y: 0, width: 1140, height: 160 });
  });

  test("takes in a self relation’s loop and the caption beyond it", () => {
    const loop = {
      points: [
        { x: 340, y: 44 },
        { x: 374, y: 44 },
        { x: 374, y: 66 },
        { x: 340, y: 66 },
      ],
      path: "M340 44",
      caption: { x: 430, y: 55 },
      captionBox: { x: 384, y: 42, width: 92, height: 26 },
    };
    expect(diagramBounds([card], new Map([["loop", loop]]))).toStrictEqual({
      x: 0,
      y: 0,
      width: 476,
      height: 120,
    });
  });

  test("takes in a wire that runs above the cards", () => {
    const wire = {
      points: [
        { x: 100, y: 0 },
        { x: 100, y: -40 },
        { x: 600, y: -40 },
      ],
      path: "M100 0",
      caption: null,
      captionBox: null,
    };
    expect(diagramBounds([card], new Map([["up", wire]]))).toStrictEqual({
      x: 0,
      y: -40,
      width: 600,
      height: 160,
    });
  });
});

describe("sameViewport", () => {
  const fitted = { x: 35, y: 205.2, zoom: 0.7 };

  test("holds for the view as it was fitted, give or take rounding", () => {
    expect(sameViewport(fitted, { x: 35.2, y: 205, zoom: 0.7002 })).toBe(true);
  });

  test.each([
    ["panned", { x: 135, y: 205.2, zoom: 0.7 }],
    ["zoomed", { x: 35, y: 205.2, zoom: 0.8 }],
  ])("breaks once the view is %s", (_move, view) => {
    expect(sameViewport(fitted, view)).toBe(false);
  });
});

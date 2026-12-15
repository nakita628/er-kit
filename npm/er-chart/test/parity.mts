// What every binding is held to: the fixtures the Rust core is held to. What crosses into
// JavaScript has to be what the TypeScript tools drew, whether the addon or the WebAssembly
// module drew it.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vite-plus/test";

import type * as browser from "../browser.mjs";
import type { Box, DiagramSchema, LaidWire, LayoutPositions, WireEnds } from "../index.js";

/** The functions the addon and the browser build both have. */
export type Core = typeof browser;

export type Case = {
  readonly seed: number;
  readonly schema: DiagramSchema;
  readonly positions: LayoutPositions;
  readonly scattered: LayoutPositions;
  readonly svgLight: string;
  readonly svgDark: string;
  readonly svgScattered: string;
  readonly wires: { readonly cards: readonly Box[]; readonly wires: readonly Required<WireEnds>[] };
  readonly laid: readonly LaidWire[];
  readonly captions: readonly (readonly string[])[];
  readonly paths: readonly string[];
};

type Label = {
  readonly text: string;
  readonly maxWidth: number;
  readonly advance: number;
  readonly units: number;
  readonly cut: string;
};

const dir =
  process.env["ER_CHART_FIXTURES"] ??
  join(import.meta.dirname, "../../../shared/rust-er-chart/tests/fixtures");

function read<T>(name: string): T {
  // The fixtures are written by the reference tools in exactly these shapes.
  return JSON.parse(readFileSync(join(dir, name), "utf8")) as T;
}

const cases = readdirSync(dir)
  .filter((name) => name.startsWith("case-"))
  .toSorted()
  .map((name) => read<Case>(name));

/** The first fixture with something on it. */
export function firstDrawn(): Case {
  const drawn = cases.find((one) => one.schema.models.length > 0);
  if (drawn === undefined) throw new Error("no fixture draws a model");
  return drawn;
}

/** Holds one binding to the fixtures. */
export function holdsToTheFixtures(core: Core): void {
  test("has fixtures to hold the binding to", () => {
    expect(cases.length).toBeGreaterThan(0);
  });

  describe.each(cases)("case $seed", (c) => {
    test("autoLayout places the blocks where dagre does", () => {
      expect(core.autoLayout(c.schema)).toStrictEqual(c.positions);
    });

    test("renderSvg draws what the TypeScript tools draw", () => {
      // The fixtures are drawn along the grid, which is no longer what a drawing gets unasked.
      const drawn = { ...c.schema, wireStyle: "orthogonal" } as const;
      expect(core.renderSvg({ ...drawn, positions: c.positions })).toBe(c.svgLight);
      expect(core.renderSvg({ ...drawn, positions: c.positions, theme: "dark" })).toBe(c.svgDark);
      expect(core.renderSvg({ ...drawn, positions: c.scattered })).toBe(c.svgScattered);
    });

    test("renderSvg lays a drawing out when it is given no positions", () => {
      expect(core.renderSvg({ ...c.schema, wireStyle: "orthogonal" })).toBe(c.svgLight);
    });

    test("layoutWires routes and captions the same", () => {
      expect(core.layoutWires(c.wires.wires, c.wires.cards, "orthogonal")).toStrictEqual(c.laid);
    });

    test("edgeCaption and polylinePath read the same", () => {
      expect(c.schema.relations.map((relation) => core.edgeCaption(relation))).toStrictEqual(
        c.captions,
      );
      expect(
        c.wires.wires.map((wire) =>
          core.polylinePath([wire.source, { x: wire.target.x, y: wire.source.y }, wire.target]),
        ),
      ).toStrictEqual(c.paths);
    });
  });

  describe("labels", () => {
    test.each(read<readonly Label[]>("labels.json"))("measures and cuts $text", (label) => {
      expect(core.textUnits(label.text)).toBe(label.units);
      expect(core.truncateLabel(label.text, label.maxWidth, label.advance)).toBe(label.cut);
    });
  });

  describe("input", () => {
    test("refuses a schema that is not one, rather than drawing it", () => {
      // @ts-expect-error -- a model without a name is what the types forbid and the addon refuses
      expect(() => core.renderSvg({ models: [{ fields: [] }], relations: [] })).toThrow(/name/u);
    });

    test("reads either tool's word for a relation no foreign key backs", () => {
      const end = { field: "id", cardinality: "one" } as const;
      const svg = (origin: "relations" | "annotated" | "declared" | "inferred") =>
        core.renderSvg({
          models: [
            { name: "a", fields: [{ name: "id", kind: "scalar", type: "Int" }] },
            { name: "b", fields: [{ name: "id", kind: "scalar", type: "Int" }] },
          ],
          relations: [{ origin, from: { model: "a", ...end }, to: { model: "b", ...end } }],
        });
      expect(svg("inferred")).not.toContain('stroke-dasharray="5 4"');
      expect(svg("relations")).toContain('stroke-dasharray="5 4"');
      expect(svg("annotated")).toBe(svg("relations"));
      expect(svg("declared")).toBe(svg("relations"));
    });
  });

  describe("cards", () => {
    const model = {
      name: "post",
      fields: [
        { name: "id", kind: "scalar", type: "Int", isRequired: true, isId: true },
        { name: "slug", kind: "scalar", type: "String", isRequired: true, isUnique: true },
        { name: "tags", kind: "scalar", type: "String", isList: true, isRequired: true },
        {
          name: "at",
          kind: "scalar",
          type: "DateTime",
          attributes: ["@default(now())", '@map("created")'],
          documentation: "When it was written.\nNot when it was published.",
        },
        { name: "author", kind: "object", type: "user" },
      ],
      indexes: [
        { type: "normal", fields: ["at"] },
        { type: "unique", fields: ["id", "at"] },
        { type: "id", fields: ["id"] },
      ],
    } as const;
    const [id, slug, tags, at] = model.fields;

    test("has the measures as constants and as one object", () => {
      expect(core.GRID).toBe(20);
      expect(core.NODE_WIDTH).toBe(340);
      expect(core.MODEL_HANDLE).toBe("__model");
      expect(core.measures().EDGE_BEND_RADIUS).toBe(core.EDGE_BEND_RADIUS);
    });

    test("labels a field's type and spells out its notes", () => {
      expect([id, slug, tags, at].map((field) => core.fieldTypeLabel(field))).toStrictEqual([
        "Int",
        "String",
        "String[]",
        "DateTime?",
      ]);
      expect(core.fieldDetail(id)).toBe("");
      expect(core.fieldDetail(at)).toBe("@default(now()) · When it was written.");
      expect(core.fieldDetail(at, ["@map("])).toBe('@map("created") · When it was written.');
    });

    test("lists the fields, constraints and unique columns a card shows", () => {
      expect(core.diagramFields(model).map((field) => field.name)).toStrictEqual([
        "id",
        "slug",
        "tags",
        "at",
      ]);
      expect(core.diagramConstraints(model).map((index) => index.type)).toStrictEqual([
        "id",
        "unique",
        "normal",
      ]);
      expect(core.uniqueColumns(model)).toStrictEqual(["at", "id", "slug"]);
    });

    test("measures a card as the layout does", () => {
      const rows = 3 * core.NODE_ROW_HEIGHT + core.NODE_ROW_HEIGHT + core.NODE_DESCRIPTION_HEIGHT;
      const constraints = 3 * core.NODE_CONSTRAINT_HEIGHT + core.NODE_PADDING;
      expect(core.nodeHeight(model)).toBe(
        core.NODE_HEADER_HEIGHT + 2 * core.NODE_PADDING + rows + constraints,
      );
      expect(core.enumHeight({ name: "role", values: ["admin", "user"] })).toBe(
        core.NODE_HEADER_HEIGHT + 2 * core.NODE_PADDING + 2 * core.NODE_ROW_HEIGHT,
      );
    });

    test("positionsFor keeps what is stored and lays out the rest", () => {
      const { schema, positions, scattered } = firstDrawn();
      const [name] = Object.keys(positions) as [string];
      expect(core.positionsFor(schema, {})).toStrictEqual(positions);
      expect(core.positionsFor(schema, scattered)).toStrictEqual(scattered);
      expect(
        core.positionsFor(schema, { [name]: { x: 1, y: 2 }, gone: { x: 0, y: 0 } }),
      ).toStrictEqual({ ...positions, [name]: { x: 1, y: 2 } });
    });
  });

  describe("wire styles", () => {
    const { schema, positions, wires, svgLight } = firstDrawn();

    test("lays wires as curves unless it is asked otherwise", () => {
      const curved = core.layoutWires(wires.wires, wires.cards);
      expect(core.layoutWires(wires.wires, wires.cards, "curved")).toStrictEqual(curved);
      expect(core.layoutWires(wires.wires, wires.cards, "orthogonal")).not.toStrictEqual(curved);
      expect(core.renderSvg({ ...schema, positions })).toBe(
        core.renderSvg({ ...schema, positions, wireStyle: "curved" }),
      );
    });

    test("draws the diagram in the style it is asked for, and refuses one it does not know", () => {
      expect(core.renderSvg({ ...schema, positions, wireStyle: "orthogonal" })).toBe(svgLight);
      expect(core.renderSvg({ ...schema, positions, wireStyle: "curved" })).not.toBe(svgLight);
      // @ts-expect-error -- a style the types do not name is one the engine refuses
      expect(() => core.layoutWires(wires.wires, wires.cards, "wavy")).toThrow(/wire style/u);
    });

    test("lays a curved wire with a path of its own, level at both ends", () => {
      const [laid] = core.layoutWires(
        [{ source: { x: 0, y: 0 }, target: { x: 240, y: 100 } }],
        [],
        "curved",
      );
      expect(laid?.path).toBe("M0 0L20 0C120 0 120 100 220 100L240 100");
      expect([laid?.points[0], laid?.points.at(-1)]).toStrictEqual([
        { x: 0, y: 0 },
        { x: 240, y: 100 },
      ]);
      expect(core.renderSvg({ ...schema, positions, wireStyle: "curved" })).toContain("C");
    });
  });
}

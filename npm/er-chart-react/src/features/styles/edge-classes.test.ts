import { describe, expect, test } from "vite-plus/test";

import type { EdgeKind } from "../../types.js";
import { edgeLabelClass, edgePathClass } from "./edge-classes.js";

const KINDS: readonly EdgeKind[] = ["inferred", "annotated", "implicit-many-to-many", "enum"];

function classes(className: string) {
  return new Set(className.split(" "));
}

describe("edgePathClass", () => {
  // A dashed edge means "nothing in the database enforces this", not "many to many".
  test("dashes the relations no foreign key backs, and dots the enum links finer", () => {
    expect(
      KINDS.map((kind) => {
        const path = classes(edgePathClass(kind, undefined));
        if (path.has("[stroke-dasharray:5_4]")) return "dashed";
        return path.has("[stroke-dasharray:2_4]") ? "dotted" : "solid";
      }),
    ).toStrictEqual(["solid", "dashed", "dashed", "dotted"]);
  });

  test("draws a relation in the edge colour and an enum link in the enum colour", () => {
    expect(
      KINDS.map((kind) =>
        [...classes(edgePathClass(kind, undefined))].find((c) => c.startsWith("stroke-(")),
      ),
    ).toStrictEqual([
      "stroke-(--erk-edge)!",
      "stroke-(--erk-edge)!",
      "stroke-(--erk-edge)!",
      "stroke-(--erk-enum)!",
    ]);
  });

  test("picks a highlighted edge out in the accent, keeping its dashes", () => {
    const path = classes(edgePathClass("annotated", "highlighted"));
    expect([
      path.has("stroke-(--erk-accent)!"),
      path.has("stroke-(--erk-edge)!"),
      path.has("[stroke-dasharray:5_4]"),
    ]).toStrictEqual([true, false, true]);
  });

  test("steps a dimmed edge back, an enum link as far as a relation", () => {
    expect(
      KINDS.map((kind) => classes(edgePathClass(kind, "dimmed")).has("opacity-25")),
    ).toStrictEqual([true, true, true, true]);
  });

  test("draws an enum link quieter than a relation while nothing is selected", () => {
    expect(
      KINDS.map((kind) => classes(edgePathClass(kind, undefined)).has("opacity-75")),
    ).toStrictEqual([false, false, false, true]);
  });
});

describe("edgeLabelClass", () => {
  test("steps the caption of a dimmed edge back with it", () => {
    expect(
      ([undefined, "highlighted", "dimmed"] as const).map((emphasis) =>
        classes(edgeLabelClass(emphasis)).has("opacity-30"),
      ),
    ).toStrictEqual([false, false, true]);
  });
});

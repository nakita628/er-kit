import { nodeHeight } from "er-chart";
import { describe, expect, test } from "vite-plus/test";

import type { DiagramField } from "../../schema.js";
import {
  ENUM_WIDTH,
  NODE_CONSTRAINT_HEIGHT,
  NODE_ROW_HEIGHT,
  NODE_WIDTH,
} from "../engine/engine.js";
import {
  CONSTRAINT_HEIGHT,
  ENUM_CARD_WIDTH,
  fieldRowClass,
  MODEL_CARD_WIDTH,
  ROW_HANDLE_TOP,
  ROW_HEIGHT,
} from "./sizes.js";

/** The height the layout gives a field's row: what a card with it is taller by than one without. */
function fieldRowHeight(field: DiagramField) {
  const card = (fields: readonly DiagramField[]) =>
    nodeHeight({ name: "m", fields: fields.map((one) => ({ ...one, name: "f", kind: "scalar" })) });
  return card([field]) - card([]);
}

/** The pixels a `w-[Npx]` / `h-[Npx]` / `top-[Npx]!` class sets. */
function pixels(className: string) {
  return Number(/\[(\d+)px\]/u.exec(className)?.[1]);
}

describe("the card measures", () => {
  test("draws a card as wide as the layout places it", () => {
    expect([pixels(MODEL_CARD_WIDTH), pixels(ENUM_CARD_WIDTH)]).toStrictEqual([
      NODE_WIDTH,
      ENUM_WIDTH,
    ]);
  });

  test("draws the rows and constraints as tall as the layout counts them", () => {
    expect([pixels(ROW_HEIGHT), pixels(CONSTRAINT_HEIGHT)]).toStrictEqual([
      NODE_ROW_HEIGHT,
      NODE_CONSTRAINT_HEIGHT,
    ]);
  });

  test.each([
    { kind: "scalar", documentation: null },
    { kind: "scalar", documentation: "The address mail goes to" },
    { kind: "scalar", documentation: null, attributes: ["@default(now())"] },
  ])("sizes a field row as the layout does: %o", (field) => {
    expect(pixels(fieldRowClass(field))).toBe(fieldRowHeight(field));
  });

  test("hangs the handles level with the middle of the name", () => {
    expect(pixels(ROW_HANDLE_TOP)).toBe(NODE_ROW_HEIGHT / 2);
  });
});

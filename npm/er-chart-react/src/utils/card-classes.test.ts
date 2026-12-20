import { describe, expect, test } from "vite-plus/test";

import {
  cardClass,
  constraintBadge,
  fieldLineClass,
  fieldTypeClass,
  HANDLE,
  modelCardClass,
  ROW_HANDLE,
  UNIQUE_BADGE,
} from "./card-classes.js";
import { ROW_HANDLE_TOP } from "./sizes.js";

function classes(className: string) {
  return new Set(className.split(" "));
}

describe("modelCardClass", () => {
  const lit = { dim: false, used: new Set(["id"]) };
  const left = { dim: true, used: new Set<string>() };

  test("rings a selected card, whatever the statement drawn", () => {
    expect([modelCardClass(true, null), modelCardClass(true, left)]).toStrictEqual([
      cardClass(true),
      cardClass(true),
    ]);
  });

  test("frames a card the statement reads in the accent", () => {
    expect(modelCardClass(false, lit)).toBe("border-(--erk-accent)");
  });

  test("steps a card the statement leaves out back, whole", () => {
    expect(classes(modelCardClass(false, left)).has("opacity-35")).toBe(true);
  });

  test("leaves a card as it is while no statement is drawn", () => {
    expect(modelCardClass(false, null)).toBe(cardClass(false));
  });
});

describe("fieldLineClass", () => {
  test("fades a column the statement leaves unread, and only that one", () => {
    expect(
      [false, true, null].map((read) => classes(fieldLineClass(read)).has("text-(--erk-faint)")),
    ).toStrictEqual([true, false, false]);
  });
});

describe("fieldTypeClass", () => {
  test("writes an enum type in the enum colour, and every other in the muted one", () => {
    expect(
      [fieldTypeClass("enum"), fieldTypeClass("scalar")].map((name) => classes(name)),
    ).toStrictEqual([
      classes("shrink-0 text-[11px] text-(--erk-enum)"),
      classes("shrink-0 text-[11px] text-(--erk-muted)"),
    ]);
  });
});

describe("constraintBadge", () => {
  test.each([
    ["id", "key", "text-(--erk-key)"],
    ["unique", "unique", "text-(--erk-unique)"],
    ["normal", "index", "text-(--erk-muted)"],
    ["fulltext", "fulltext", "text-(--erk-muted)"],
  ] as const)("names a %s constraint %s, in %s", (type, label, colour) => {
    const badge = constraintBadge(type);
    expect([badge.label, classes(badge.className).has(colour)]).toStrictEqual([label, true]);
  });

  test("draws the UK chip as the unique constraint chip", () => {
    expect(UNIQUE_BADGE).toBe(constraintBadge("unique").className);
  });
});

describe("the handles", () => {
  test("hangs a row handle where the row handle sits, and lets no wire start from it", () => {
    expect(classes(ROW_HANDLE)).toStrictEqual(new Set([HANDLE, ROW_HANDLE_TOP]));
  });
});

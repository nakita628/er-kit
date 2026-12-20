import { describe, expect, test } from "vite-plus/test";

import { keyAction } from "./key-action.js";
import type { KeyPlace, KeyPress } from "./key-action.js";

const PLAIN = { ctrlKey: false, metaKey: false, altKey: false, shiftKey: false };
const ON_CELL: KeyPlace = { typing: false, onCell: true, inCell: true, selecting: false };
const IN_CELL: KeyPlace = { ...ON_CELL, onCell: false };
const ELSEWHERE: KeyPlace = { ...IN_CELL, inCell: false };
const TYPING: KeyPlace = { ...ELSEWHERE, typing: true };

function press(key: string, modifiers: Partial<KeyPress> = {}): KeyPress {
  return { ...PLAIN, ...modifiers, key };
}

describe("keyAction", () => {
  test("takes / to the search from anywhere but a box being typed into", () => {
    expect(
      [ON_CELL, IN_CELL, ELSEWHERE, TYPING].map((place) => keyAction(press("/"), place)),
    ).toStrictEqual(["search", "search", "search", null]);
  });

  test("leaves / with a modifier to the browser", () => {
    expect(
      [{ ctrlKey: true }, { metaKey: true }, { altKey: true }].map((modifiers) =>
        keyAction(press("/", modifiers), ON_CELL),
      ),
    ).toStrictEqual([null, null, null]);
  });

  test("starts an edit on Enter on a cell, and leaves Enter on a button in it to the button", () => {
    expect(
      [ON_CELL, IN_CELL, ELSEWHERE, TYPING].map((place) => keyAction(press("Enter"), place)),
    ).toStrictEqual(["edit", null, null, null]);
  });

  test("copies the cell the focus is in on ⌘C and Ctrl+C", () => {
    expect([
      keyAction(press("c", { metaKey: true }), ON_CELL),
      keyAction(press("c", { ctrlKey: true }), IN_CELL),
      keyAction(press("C", { ctrlKey: true }), ON_CELL),
      keyAction(press("c"), ON_CELL),
      keyAction(press("c", { ctrlKey: true }), ELSEWHERE),
      keyAction(press("c", { ctrlKey: true }), TYPING),
    ]).toStrictEqual(["copy", "copy", "copy", null, null, null]);
  });

  test("leaves the copy to the browser when text is picked out", () => {
    expect(keyAction(press("c", { ctrlKey: true }), { ...ON_CELL, selecting: true })).toBeNull();
  });
});

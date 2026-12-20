// The keys a table is driven with, read apart from the DOM: what a key press asks for, given where
// the focus is. Pure.

/** A key press, as much of it as the grid reads. */
export type KeyPress = {
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
  readonly shiftKey: boolean;
};

/** Where the focus was when the key came. */
export type KeyPlace = {
  /** In a box that is typed into: every key there is the box's own. */
  readonly typing: boolean;
  /** On a cell itself, rather than on a button inside it. */
  readonly onCell: boolean;
  /** On a cell or on something inside one. */
  readonly inCell: boolean;
  /** Text is picked out on the page: the browser's own copy takes that. */
  readonly selecting: boolean;
};

/** What a key asks of the grid. */
export type KeyAction = "search" | "edit" | "copy";

/**
 * `/` goes to the search, Enter on a cell starts editing it, ⌘C / Ctrl+C copies the cell the focus
 * is in. Nothing while typing, and Enter on a button inside a cell is left to press the button.
 */
export function keyAction(press: KeyPress, place: KeyPlace): KeyAction | null {
  if (place.typing || press.altKey) return null;
  const command = press.ctrlKey || press.metaKey;
  if (press.key === "/" && !command) return "search";
  if (press.key === "Enter" && !command && !press.shiftKey && place.onCell) return "edit";
  if (press.key.toLowerCase() === "c" && command && !press.shiftKey) {
    return place.inCell && !place.selecting ? "copy" : null;
  }
  return null;
}

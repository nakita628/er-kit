import type { KeyboardEvent, RefObject } from "react";

import { keyAction } from "@/utils/key-action.js";

/** The row and the column of a cell, as the grid marks them on it. */
export type CellPlace = { readonly id: string; readonly field: string };

const MARKED = "[data-erk-row][data-erk-field]";
const CELL = '[role="gridcell"], [role="rowheader"]';
const TYPED_INTO = 'input, textarea, select, [contenteditable="true"]';

function placeOf(marked: Element | null): CellPlace | null {
  if (!(marked instanceof HTMLElement)) return null;
  const { erkRow: id, erkField: field } = marked.dataset;
  return id === undefined || field === undefined ? null : { id, field };
}

type GridKeyHandlers = {
  readonly onEditCell: (cell: CellPlace) => void;
  readonly onCopyCell: (cell: CellPlace) => void;
};

/**
 * The keys of a table, for its outermost element (`root`) in the capture phase, ahead of the
 * table's own: `/` moves to the search box, Enter on a cell starts editing it, and ⌘C / Ctrl+C
 * copies the cell the focus is in.
 */
export function useGridKeys(
  root: RefObject<HTMLElement | null>,
  { onEditCell, onCopyCell }: GridKeyHandlers,
): (event: KeyboardEvent) => void {
  return (event) => {
    const { target } = event;
    // A dialog's keys come up through React's tree, though it is drawn outside the table.
    if (!(target instanceof Element) || root.current?.contains(target) !== true) return;
    const onCell = target.matches(CELL);
    const cell = placeOf(target.closest(MARKED) ?? (onCell ? target.querySelector(MARKED) : null));
    const action = keyAction(event, {
      typing: target.matches(TYPED_INTO),
      onCell,
      inCell: cell !== null,
      selecting: (globalThis.getSelection()?.toString() ?? "") !== "",
    });
    if (action === null) return;
    if (action === "search") {
      const search = root.current.querySelector('input[type="search"]');
      if (!(search instanceof HTMLElement)) return;
      search.focus();
    } else if (cell === null) {
      return;
    } else if (action === "edit") {
      onEditCell(cell);
    } else {
      onCopyCell(cell);
    }
    // The table reads a letter as a search of its rows, and Enter as an action on the row.
    event.preventDefault();
    event.stopPropagation();
  };
}

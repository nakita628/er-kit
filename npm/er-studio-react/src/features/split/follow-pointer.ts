// The pointer, read on the whole page while a handle is dragged.

/**
 * Follows the pointer until it is let go: the pointer leaves a thin handle at once while
 * dragging, so the moves are read on the whole page, and the cursor and the text selection are
 * held on the body meanwhile.
 */
export function followPointer(
  cursor: "col-resize" | "row-resize",
  onMove: (pointer: PointerEvent) => void,
): void {
  const stop = () => {
    globalThis.removeEventListener("pointermove", onMove);
    globalThis.removeEventListener("pointerup", stop);
    globalThis.removeEventListener("pointercancel", stop);
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
  };
  globalThis.addEventListener("pointermove", onMove);
  globalThis.addEventListener("pointerup", stop);
  globalThis.addEventListener("pointercancel", stop);
  document.body.style.cursor = cursor;
  document.body.style.userSelect = "none";
}

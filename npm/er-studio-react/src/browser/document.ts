// The page itself: its colour scheme, and the cursor held while a handle is dragged.
import type { Theme } from "er-diagram-react";

/** Whether the system asks for a dark page. */
export function prefersDark(): boolean {
  return (
    typeof globalThis.matchMedia === "function" &&
    globalThis.matchMedia("(prefers-color-scheme: dark)").matches
  );
}

/** Puts the page in the theme: Tailwind's and HeroUI's `dark` class, and the browser's own controls. */
export function applyTheme(theme: Theme): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.style.colorScheme = theme;
}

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

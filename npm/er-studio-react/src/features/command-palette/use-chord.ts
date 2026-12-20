import { useEffect, useLayoutEffect, useRef } from "react";

import { isChord } from "@/utils/shortcut.js";

/** Calls `onChord` on Meta/Control + `key`, from anywhere on the page. */
export function useChord(key: string, onChord: () => void): void {
  const latest = useRef(onChord);
  useLayoutEffect(() => {
    latest.current = onChord;
  });
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isChord(event, key)) return;
      event.preventDefault();
      latest.current();
    };
    globalThis.addEventListener("keydown", onKeyDown);
    return () => {
      globalThis.removeEventListener("keydown", onKeyDown);
    };
  }, [key]);
}

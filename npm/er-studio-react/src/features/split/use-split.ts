import { useCallback, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent, RefObject } from "react";

import { loadString, saveString } from "@/features/storage/storage.js";
import { clampRatio, parseRatio, ratioAfterKey, ratioAt } from "@/utils/split.js";
import type { Direction } from "@/utils/split.js";

import { followPointer } from "./follow-pointer.js";

export type Split = {
  readonly container: RefObject<HTMLDivElement | null>;
  readonly ratio: number;
  readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  readonly reset: () => void;
};

/** The share of two panes: remembered under `storageKey`, dragged, moved with the keys, reset. */
export function useSplit(input: {
  readonly direction: Direction;
  readonly storageKey: string;
  readonly defaultRatio: number;
  readonly min: number;
  readonly max: number;
}): Split {
  const { direction, storageKey, defaultRatio, min, max } = input;
  const container = useRef<HTMLDivElement | null>(null);
  const [ratio, setRatio] = useState(() => parseRatio(loadString(storageKey), defaultRatio));
  const persist = useCallback(
    (next: number) => {
      const bounded = clampRatio(next, min, max);
      setRatio(bounded);
      saveString(storageKey, String(bounded));
    },
    [storageKey, min, max],
  );
  const onPointerDown = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const element = container.current;
      if (element === null || event.button !== 0) return;
      event.preventDefault();
      const box = element.getBoundingClientRect();
      followPointer(direction === "row" ? "col-resize" : "row-resize", (pointer) => {
        persist(ratioAt(pointer, box, direction));
      });
    },
    [direction, persist],
  );
  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      const next = ratioAfterKey(event.key, direction, ratio, { min, max });
      if (next === null) return;
      event.preventDefault();
      persist(next);
    },
    [direction, persist, ratio, min, max],
  );
  const reset = useCallback(() => {
    persist(defaultRatio);
  }, [persist, defaultRatio]);
  return { container, ratio, onPointerDown, onKeyDown, reset };
}

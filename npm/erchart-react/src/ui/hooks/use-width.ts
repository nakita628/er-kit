import { useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";

/**
 * The width of an element, kept up to date as it is resized; null until it is first measured. The
 * first measure is taken before the browser paints, so what depends on it is right from the first
 * frame.
 */
export function useWidth<E extends HTMLElement>(): readonly [RefObject<E | null>, number | null] {
  const ref = useRef<E>(null);
  const [width, setWidth] = useState<number | null>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (element === null) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (entry !== undefined) setWidth(entry.contentRect.width);
    });
    observer.observe(element);
    setWidth(element.getBoundingClientRect().width);
    return () => {
      observer.disconnect();
    };
  }, []);
  return [ref, width];
}

import type { KeyboardEvent, PointerEvent, ReactNode, RefObject } from "react";

import { splitGrid } from "../../features/split/split.js";
import type { Direction } from "../../features/split/split.js";

const HANDLE_PX = 6;

/** Two panes and the handle between them, sharing the room at `ratio`. Pure: the share is the caller's. */
export function SplitLayout({
  direction,
  ratio,
  label,
  first,
  second,
  container,
  onPointerDown,
  onKeyDown,
  onReset,
}: {
  readonly direction: Direction;
  readonly ratio: number;
  readonly label: string;
  readonly first: ReactNode;
  readonly second: ReactNode;
  readonly container?: RefObject<HTMLDivElement | null>;
  readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  readonly onReset: () => void;
}): ReactNode {
  return (
    <div
      ref={container}
      className="grid min-h-0 min-w-0 flex-1"
      style={splitGrid(direction, ratio, HANDLE_PX)}
    >
      {first}
      <button
        type="button"
        aria-label={label}
        title={`${label} — drag, or use the arrow keys; double-click to reset`}
        className={`m-0 block appearance-none border-0 bg-(--erk-line) p-0 transition-colors hover:bg-(--erk-accent) focus-visible:bg-(--erk-accent) focus-visible:outline-none ${
          direction === "row" ? "cursor-col-resize" : "cursor-row-resize"
        }`}
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        onDoubleClick={onReset}
      />
      {second}
    </div>
  );
}

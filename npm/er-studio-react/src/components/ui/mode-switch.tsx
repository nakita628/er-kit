import type { ReactNode } from "react";

import { PILL } from "../../features/styles/classes.js";

/** Two or more ways to show the same thing, as pills: the one in use is marked. */
export function ModeSwitch<Mode extends string>({
  modes,
  selected,
  onSelect,
  label,
}: {
  readonly modes: readonly Mode[];
  readonly selected: Mode;
  readonly onSelect: (mode: Mode) => void;
  readonly label?: string;
}): ReactNode {
  return (
    <fieldset className="m-0 flex items-center gap-1 border-0 p-0" aria-label={label}>
      {modes.map((mode) => (
        <button
          key={mode}
          type="button"
          aria-pressed={mode === selected}
          className={`${PILL} cursor-pointer ${
            mode === selected
              ? "border-(--erk-accent) bg-(--erk-accent-soft) text-(--erk-accent-text)"
              : "border-(--erk-line) bg-(--erk-canvas) text-(--erk-muted) hover:border-(--erk-accent)"
          }`}
          onClick={() => {
            onSelect(mode);
          }}
        >
          {mode}
        </button>
      ))}
    </fieldset>
  );
}

import type { ReactNode } from "react";
import { LuList, LuWorkflow } from "react-icons/lu";

import type { SchemaView } from "../../types.js";

const BUTTON =
  "inline-flex min-h-9 cursor-pointer items-center gap-1.5 px-3 text-[13px] aria-pressed:bg-(--erk-accent) aria-pressed:text-white";

/**
 * The choice between the list and the diagram, on a narrow canvas: neither is forced, the list is
 * only where a narrow canvas starts. Pure: the canvas keeps the choice.
 */
export function ViewSwitch({
  view,
  onChange,
}: {
  readonly view: SchemaView;
  readonly onChange: (view: SchemaView) => void;
}): ReactNode {
  return (
    <fieldset className="m-0 inline-flex overflow-hidden rounded-lg border border-(--erk-line-strong) bg-(--erk-surface) p-0 text-(--erk-ink)">
      <legend className="sr-only">Show the schema as</legend>
      <button
        type="button"
        aria-pressed={view === "list"}
        className={BUTTON}
        onClick={() => {
          onChange("list");
        }}
      >
        <LuList size={15} aria-hidden="true" />
        List
      </button>
      <button
        type="button"
        aria-pressed={view === "diagram"}
        className={BUTTON}
        onClick={() => {
          onChange("diagram");
        }}
      >
        <LuWorkflow size={15} aria-hidden="true" />
        Diagram
      </button>
    </fieldset>
  );
}

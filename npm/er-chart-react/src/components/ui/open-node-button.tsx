import type { ReactNode } from "react";
import { LuExternalLink } from "react-icons/lu";

import type { DiagramNodeRef, OpenNode } from "../../types.js";

/**
 * The way into a node's page: one click, on something you can see. `nodrag`/`nopan` keep React
 * Flow from reading the press as the start of a drag, so the click reaches the button. Where the
 * page is (a route, a modal, a new tab) is the host's to decide; with no `onOpen` there is no
 * button.
 */
export function OpenNodeButton({
  node,
  onOpen,
}: {
  readonly node: DiagramNodeRef;
  readonly onOpen: OpenNode;
}): ReactNode {
  if (onOpen === null) return null;
  return (
    <button
      type="button"
      title={`Open ${node.name}`}
      aria-label={`Open ${node.name}`}
      className="nodrag nopan inline-flex shrink-0 cursor-pointer opacity-60 hover:opacity-100 focus-visible:opacity-100"
      onClick={(event) => {
        event.stopPropagation();
        onOpen(node);
      }}
    >
      <LuExternalLink size={13} aria-hidden="true" />
    </button>
  );
}

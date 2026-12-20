import type { ReactNode } from "react";

import { SplitLayout } from "@/components/ui/split-layout.js";
import { useWidth } from "@/features/responsive/use-width.js";
import { SPLIT_STACK_WIDTH, splitDirection } from "@/utils/responsive.js";
import type { Direction } from "@/utils/split.js";

import { useSplit } from "./use-split.js";

type Props = {
  readonly direction: Direction;
  readonly storageKey: string;
  readonly defaultRatio: number;
  readonly min?: number;
  readonly max?: number;
  readonly label: string;
  readonly first: ReactNode;
  readonly second: ReactNode;
};

/** The two panes in the direction they are laid out in, and the share of it they remember. */
function Panes({ direction, storageKey, defaultRatio, min = 0.15, max = 0.85, ...panes }: Props) {
  const split = useSplit({ direction, storageKey, defaultRatio, min, max });
  return (
    <SplitLayout
      direction={direction}
      ratio={split.ratio}
      label={panes.label}
      first={panes.first}
      second={panes.second}
      container={split.container}
      onPointerDown={split.onPointerDown}
      onKeyDown={split.onKeyDown}
      onReset={split.reset}
    />
  );
}

/**
 * Two panes with a handle between them, dragged to change how they share the room. The share is
 * remembered under `storageKey`; a double click on the handle puts it back, and the arrow keys,
 * Home and End move it when it has the focus.
 *
 * It answers to its own width: two panes side by side in less than `stackBelow` pixels (40rem;
 * 0 never stacks) are stacked instead, the second under the first, sharing the height evenly
 * until dragged. The stacked share is remembered apart from the side-by-side one.
 */
export function SplitPane({
  stackBelow = SPLIT_STACK_WIDTH,
  ...props
}: Props & { readonly stackBelow?: number }): ReactNode {
  const [container, width] = useWidth<HTMLDivElement>();
  const direction = splitDirection(props.direction, width, stackBelow);
  const stacked = direction !== props.direction;
  return (
    <div ref={container} className="flex min-h-0 min-w-0 flex-1">
      <Panes
        {...props}
        // A direction is its own pair of panes: the share is read again when it changes.
        key={direction}
        direction={direction}
        storageKey={stacked ? `${props.storageKey}:stacked` : props.storageKey}
        defaultRatio={stacked ? 0.5 : props.defaultRatio}
      />
    </div>
  );
}

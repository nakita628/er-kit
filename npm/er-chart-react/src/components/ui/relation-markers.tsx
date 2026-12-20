import type { ReactNode } from "react";

import { cardinalityMarker, MARKER_PREFIX } from "../../features/diagram/graph.js";

// IE (crow's foot) notation, drawn towards the card the end touches: the inner symbol is the
// maximum (a bar for one, the foot for many), the outer one the minimum (a bar for mandatory, a
// circle for optional). The marker box ends where the edge meets the card, at x = 0. The export
// draws the same symbols (er-chart's `renderSvg`).
const CROW_FOOT = "M0 -8 L-12 0 L0 8 M-12 0 L0 0";
const MAX_ONE_BAR = "M-6 -6 L-6 6";
const MIN_ONE_BAR = "M-15 -6 L-15 6";

// A symbol takes the colour of the edge that uses it (`context-stroke`), highlighted ones included.
const SYMBOL = "stroke-[1.4] [stroke:context-stroke]";

const CARDINALITIES = [
  { cardinality: "one", many: false, optional: false },
  { cardinality: "zero-one", many: false, optional: true },
  { cardinality: "many", many: true, optional: false },
  { cardinality: "zero-many", many: true, optional: true },
] as const;

/**
 * The four end symbols, defined once per canvas; the edges name them by id
 * (`<prefix>-<cardinality>`, the prefix the canvas built its edges with).
 */
export function RelationMarkers({
  prefix = MARKER_PREFIX,
}: {
  readonly prefix?: string;
}): ReactNode {
  return (
    <svg className="absolute size-0" aria-hidden="true">
      <defs>
        {CARDINALITIES.map(({ cardinality, many, optional }) => (
          <marker
            key={cardinality}
            id={cardinalityMarker(cardinality, prefix)}
            viewBox="-20 -10 20 20"
            refX="0"
            refY="0"
            markerWidth="20"
            markerHeight="20"
            markerUnits="userSpaceOnUse"
            orient="auto-start-reverse"
          >
            <path className={`${SYMBOL} fill-none`} d={many ? CROW_FOOT : MAX_ONE_BAR} />
            {optional ? (
              <circle className={`${SYMBOL} fill-(--erk-surface)`} cx="-16" cy="0" r="3.2" />
            ) : (
              <path className={`${SYMBOL} fill-none`} d={MIN_ONE_BAR} />
            )}
          </marker>
        ))}
      </defs>
    </svg>
  );
}

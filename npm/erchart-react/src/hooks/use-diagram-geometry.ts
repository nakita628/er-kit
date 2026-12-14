import { useNodes, useStore } from "@xyflow/react";
import type { Edge } from "@xyflow/react";
import { useMemo, useState } from "react";

import {
  EMPTY_GEOMETRY,
  geometryEdges,
  measureCards,
  movingIds,
  NOTHING_MEASURED,
  routeGeometry,
  sameMeasure,
  stillGeometry,
} from "../lib/geometry.js";
import type { WireStyle } from "../core.js";
import type { DiagramGeometry } from "../lib/geometry.js";

/**
 * The wires of the canvas, routed over what React Flow has measured (lib/geometry.ts does the
 * work). What this hook adds is memory: the cards last routed stand until one of them has moved
 * or been measured anew, and the wires last routed stand while a card is dragged.
 */
export function useDiagramGeometry(
  edges: readonly Edge[],
  wireStyle: WireStyle = "orthogonal",
): DiagramGeometry {
  const nodes = useNodes();
  const lookup = useStore((state) => state.nodeLookup);
  const moving = useMemo(() => movingIds(nodes), [nodes]);
  // `nodes` changes whenever a card moves or is measured; the lookup is mutated in place, so it is
  // read through that render rather than subscribed to on its own.
  // Nothing is routed while a card is dragged, so nothing is measured either: measuring every card
  // and writing out its signature on every frame of a drag is work thrown away.
  const measured = useMemo(
    () =>
      moving.size > 0
        ? null
        : measureCards(
            nodes.map((node) => node.id),
            lookup,
          ),
    [nodes, lookup, moving],
  );
  // A click, a highlight or a drag's end makes new nodes with the cards where they were, and
  // routing them again would draw the same wires: kept the way React keeps a value from an earlier
  // render, and replaced only when it would route differently.
  const [kept, setKept] = useState(measured ?? NOTHING_MEASURED);
  if (measured !== null && !sameMeasure(kept, measured)) setKept(measured);
  const routed = useMemo(
    () => routeGeometry(geometryEdges(edges), kept, moving, wireStyle),
    [edges, kept, moving, wireStyle],
  );
  const [settled, setSettled] = useState<DiagramGeometry>(EMPTY_GEOMETRY);
  if (routed !== null && routed !== settled) setSettled(routed);
  return useMemo(
    () => routed ?? stillGeometry(settled, edges, moving),
    [routed, settled, edges, moving],
  );
}

import { useNodesInitialized, useReactFlow, useStore } from "@xyflow/react";
import { useCallback, useEffect, useState } from "react";

import { diagramBounds } from "@/utils/geometry.js";
import type { DiagramGeometry } from "@/utils/geometry.js";
import { settle } from "@/utils/settle.js";
import { sameViewport } from "@/utils/viewport.js";
import type { ViewportState } from "@/utils/viewport.js";

const PADDING = 0.1;

/** A fit asked for, waiting for wires routed after `stale` (null: whatever is routed will do). */
type FitRequest = { readonly stale: DiagramGeometry | null; readonly duration: number };

/** A fit fallen due: the wires to fit the view to. */
type FitTarget = { readonly geometry: DiagramGeometry; readonly duration: number };

export type Fit = {
  /**
   * Fits the view to the diagram once its wires are routed. `moved` says the cards were just
   * moved, so the wires routed now are the old ones and the fit waits for the next.
   */
  readonly requestFit: (moved: boolean) => void;
};

/**
 * Fits the view to everything drawn — the cards, the wires and their captions — rather than to the
 * cards alone, which cut a self relation's caption off at the edge of the canvas. The captions are
 * placed by the geometry pass, so a fit waits for it: when the canvas opens, and after Auto layout
 * has moved the cards and the wires have been routed again.
 *
 * A canvas that changes size (a phone turned, a side panel dragged) is fitted again while the view
 * is still the one last fitted. The view is compared, not the way it might have moved: a drag, a
 * wheel, a pinch, the zoom buttons, the minimap and a `focus` all leave a view that is not the
 * fitted one, and a view the user has moved is left where they moved it.
 */
export function useFit(geometry: DiagramGeometry, edgeCount: number): Fit {
  const { fitBounds, getNodes, getNodesBounds, getViewport } = useReactFlow();
  const measured = useNodesInitialized();
  // Every edge routed: the cards can be measured a render before their handles are, and a pass
  // over cards without handles routes nothing — fitted to that, the captions are left out again.
  const routed = geometry.size === edgeCount;
  // The first fit is asked for as the canvas opens. React Flow's own `fitView` is not used: it frames
  // the cards alone, and runs late enough to undo this one.
  const [request, setRequest] = useState<FitRequest | null>({ stale: null, duration: 0 });
  // The fit falls due in the render where the wires it waits for are there: decided during that
  // render, the way React keeps a value from an earlier one, and carried out by the effect below.
  const [due, setDue] = useState<FitTarget | null>(null);
  const [fitted, setFitted] = useState<ViewportState | null>(null);
  const width = useStore((state) => state.width);
  const height = useStore((state) => state.height);
  const transform = useStore((state) => state.transform);
  const [size, setSize] = useState({ width, height });
  if (size.width !== width || size.height !== height) {
    setSize({ width, height });
    const view = { x: transform[0], y: transform[1], zoom: transform[2] };
    if (request === null && fitted !== null && sameViewport(view, fitted)) {
      setRequest({ stale: null, duration: 0 });
    }
  }
  if (request !== null && measured && routed && geometry !== request.stale) {
    setRequest(null);
    setDue({ geometry, duration: request.duration });
  }
  useEffect(() => {
    if (due === null) return;
    const bounds = diagramBounds([getNodesBounds(getNodes())], due.geometry);
    if (bounds === null) return;
    void settle(async () => {
      await fitBounds(bounds, { padding: PADDING, duration: due.duration });
      setFitted(getViewport());
    });
  }, [due, fitBounds, getNodes, getNodesBounds, getViewport]);
  const requestFit = useCallback(
    (moved: boolean) => {
      setRequest({ stale: moved ? geometry : null, duration: 400 });
    },
    [geometry],
  );
  return { requestFit };
}

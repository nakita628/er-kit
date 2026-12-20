import { BaseEdge, EdgeLabelRenderer, getBezierPath, getSmoothStepPath } from "@xyflow/react";
import type { EdgeProps } from "@xyflow/react";
import type { ReactNode } from "react";

import { EDGE_BEND_RADIUS } from "../../features/engine/engine.js";
import { edgeLabelClass, edgePathClass } from "../../features/styles/edge-classes.js";
import type { RelationEdgeType } from "../../types.js";

/**
 * An edge routed by the shared diagram geometry, handed in as `data.geometry`, so the canvas and
 * the exported drawing draw the same wire — a self relation included, which loops clear of the
 * model instead of folding into it. Its caption goes in React Flow's label layer, placed by the
 * geometry pass beside the wire and off the cards rather than on top of either.
 */
export function RelationEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerStart,
  markerEnd,
  data,
}: EdgeProps<RelationEdgeType>): ReactNode {
  const geometry = data?.geometry ?? null;
  const [stepped, steppedX, steppedY] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    // The corner the exported drawing bends by, for the path React Flow draws until the models
    // have been measured.
    borderRadius: EDGE_BEND_RADIUS,
  });
  // A curved wire stays a curve while its card is dragged, rather than snapping to the grid.
  const ends = { sourceX, sourceY, targetX, targetY };
  const [fallback, labelX, labelY] = {
    orthogonal: () => [stepped, steppedX, steppedY] as const,
    curved: () => getBezierPath({ ...ends, sourcePosition, targetPosition }),
  }[data?.wireStyle ?? "curved"]();
  const [what, rules] = data?.caption ?? [];
  const caption = geometry?.caption ?? { x: labelX, y: labelY };
  return (
    <>
      <BaseEdge
        id={id}
        path={geometry?.path ?? fallback}
        className={edgePathClass(data?.kind ?? "inferred", data?.emphasis)}
        {...(markerStart === undefined ? {} : { markerStart })}
        {...(markerEnd === undefined ? {} : { markerEnd })}
      />
      {what === undefined ? null : (
        <EdgeLabelRenderer>
          <div
            className={edgeLabelClass(data?.emphasis)}
            style={{
              transform: `translate(-50%, -50%) translate(${caption.x}px, ${caption.y}px)`,
            }}
          >
            <div>{what}</div>
            {rules === undefined ? null : <div className="text-(--erk-faint)">{rules}</div>}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

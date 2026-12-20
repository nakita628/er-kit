// The classes an edge is drawn with, chosen from what it is and how it stands. Pure, so what a
// wire looks like is tested here rather than read off a rendered canvas.
import type { EdgeEmphasis, EdgeKind } from "../../types.js";

// React Flow paints `.react-flow__edge-path` from an unlayered stylesheet, which beats any utility
// in a layer; the stroke is the one thing it sets that is ours to set, so it is marked important.
const STROKE: Record<EdgeKind, string> = {
  inferred: "stroke-(--erk-edge)! stroke-[1.4]!",
  annotated: "stroke-(--erk-edge)! stroke-[1.4]!",
  "implicit-many-to-many": "stroke-(--erk-edge)! stroke-[1.4]!",
  // An enum link is finer, in the colour the type is written in.
  enum: "stroke-(--erk-enum)! stroke-[1.2]!",
};

// A relation no foreign key backs is dashed — that is what dashed means, not cardinality — and an
// enum link is dotted finer still, so it never reads as a relation.
const DASH: Record<EdgeKind, string> = {
  inferred: "",
  annotated: "[stroke-dasharray:5_4]",
  "implicit-many-to-many": "[stroke-dasharray:5_4]",
  enum: "[stroke-dasharray:2_4]",
};

const HIGHLIGHTED = "stroke-(--erk-accent)! stroke-2!";

function opacity(kind: EdgeKind, emphasis: EdgeEmphasis | undefined) {
  if (emphasis === "dimmed") return "opacity-25";
  return kind === "enum" ? "opacity-75" : "";
}

/** The wire: its stroke, its dashes, and how far it steps back. */
export function edgePathClass(kind: EdgeKind, emphasis: EdgeEmphasis | undefined): string {
  return [
    emphasis === "highlighted" ? HIGHLIGHTED : STROKE[kind],
    DASH[kind],
    opacity(kind, emphasis),
  ]
    .filter((part) => part !== "")
    .join(" ");
}

const LABEL =
  "nodrag nopan absolute z-1001 rounded border border-(--erk-line) bg-(--erk-surface) px-[5px] py-px font-(family-name:--erk-font-mono) text-[9.5px] leading-[13px] whitespace-nowrap text-(--erk-muted)";

/**
 * The caption chip, lifted over the cards (1000 is what React Flow elevates a selected node to),
 * and stepped back with its wire.
 */
export function edgeLabelClass(emphasis: EdgeEmphasis | undefined): string {
  return emphasis === "dimmed" ? `${LABEL} opacity-30` : LABEL;
}

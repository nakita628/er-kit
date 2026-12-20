// The schema as the canvas draws it, and the React Flow nodes and edges it is drawn with. Kept out
// of er-chart, so a generator or a server that only writes the SVG never reaches for React Flow.
//
// Everything a card or an edge draws travels in its `data`, the open callback and the routed wire
// included, so the components are pure: what they render is a function of their props alone.
import type { Edge, Node } from "@xyflow/react";

import type {
  Box,
  Point,
  RelationOrigin,
  Route,
  SchemaEnum,
  SchemaField,
  SchemaModel,
  SchemaRelation,
  WireStyle,
} from "./schema.js";

/** A relation as the canvas holds it: the drawing's own, and the id React Flow keys its edge by. */
export type CanvasRelation = SchemaRelation & { readonly id: string };

/** The schema the canvas draws: every model, relation and enum, as each front end maps it. */
export type CanvasSchema = {
  readonly models: readonly SchemaModel[];
  readonly relations: readonly CanvasRelation[];
  readonly enums: readonly SchemaEnum[];
};

/**
 * The tables a statement touches, keyed by lowercased table name, each with the lowercased columns
 * it reads; null leaves every card as it is.
 */
export type SchemaHighlight = ReadonlyMap<string, ReadonlySet<string>>;

/** What a card is told about the statement being drawn: whether it takes part, and which fields it reads. */
export type ModelHighlight = {
  readonly dim: boolean;
  readonly used: ReadonlySet<string>;
};

/** A card on the canvas, as the way into its page names it. */
export type DiagramNodeRef = { readonly kind: "model" | "enum"; readonly name: string };

/** What a card's open button does; null draws no button. */
export type OpenNode = ((node: DiagramNodeRef) => void) | null;

export type ModelNodeType = Node<
  {
    readonly model: SchemaModel;
    readonly fields: readonly SchemaField[];
    readonly highlight: ModelHighlight | null;
    readonly onOpen: OpenNode;
  },
  "model"
>;

export type EnumNodeType = Node<{ readonly value: SchemaEnum; readonly onOpen: OpenNode }, "enum">;

export type DiagramNodeType = ModelNodeType | EnumNodeType;

/** What an edge is: a relation, by where it came from (which is what dashes it), or an enum link. */
export type EdgeKind = RelationOrigin | "enum";

/** How an edge stands while a card is selected: picked out when it touches it, stepped back if not. */
export type EdgeEmphasis = "highlighted" | "dimmed";

/** Where an edge runs and where its caption sits, both in flow coordinates. */
export type EdgeGeometry = {
  /** The corners the wire turns at; `path` is these, with the corners rounded. */
  readonly points: Route;
  readonly path: string;
  /** Where the caption chip is centred, and the box it takes; null for an edge with no caption. */
  readonly caption: Point | null;
  readonly captionBox: Box | null;
};

export type RelationEdgeType = Edge<
  {
    readonly kind: EdgeKind;
    /** The caption lines, as the exported diagram writes them; empty for an enum link. */
    readonly caption: readonly string[];
    readonly emphasis?: EdgeEmphasis;
    /** The routed wire; null (or absent) while the cards are not measured, or one is being dragged. */
    readonly geometry?: EdgeGeometry | null;
    /** How the wire runs, for the path drawn while there is no geometry: during a drag. */
    readonly wireStyle?: WireStyle;
  },
  "relation"
>;

/** How the schema is shown: a diagram to read on a wide canvas, a list to read on a narrow one. */
export type SchemaView = "diagram" | "list";

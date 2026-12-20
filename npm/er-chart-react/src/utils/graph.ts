// The schema as React Flow draws it: a node per card and an edge per relation, with the
// handles and markers they meet at, and the cards read back as positions and as the diagram a
// download draws. Pure.
import type { Edge } from "@xyflow/react";

import type {
  Cardinality,
  DiagramInput,
  DiagramTheme,
  LayoutPositions,
  Palette,
  SchemaModel,
  WireStyle,
} from "@/schema.js";
import type {
  CanvasRelation,
  CanvasSchema,
  DiagramNodeType,
  EdgeGeometry,
  ModelHighlight,
  OpenNode,
  SchemaHighlight,
} from "@/types.js";

import { diagramFields, edgeCaption, MODEL_HANDLE } from "./engine.js";

export function sourceHandle(field: string) {
  return `${field}-source`;
}

export function targetHandle(field: string) {
  return `${field}-target`;
}

/** A self relation comes back into the right-hand side of the model it left, as a loop. */
export function loopTargetHandle(field: string) {
  return `${field}-loop`;
}

/** What the card of a model shows of the statement: nothing while none is drawn, its part otherwise. */
export function highlightOf(
  touched: SchemaHighlight | null,
  model: SchemaModel,
): ModelHighlight | null {
  if (touched === null) return null;
  const used = touched.get((model.dbName ?? model.name).toLowerCase());
  if (used === undefined) return { dim: true, used: new Set() };
  return {
    dim: false,
    used: new Set(
      model.fields
        .filter((field) => used.has((field.dbName ?? field.name).toLowerCase()))
        .map((field) => field.name),
    ),
  };
}

export function buildNodes(
  schema: CanvasSchema,
  positions: LayoutPositions,
  touched: SchemaHighlight | null = null,
  onOpen: OpenNode = null,
): readonly DiagramNodeType[] {
  return [
    ...schema.models.map<DiagramNodeType>((model) => ({
      id: model.name,
      type: "model",
      position: positions[model.name] ?? { x: 0, y: 0 },
      data: {
        model,
        fields: diagramFields(model),
        highlight: highlightOf(touched, model),
        onOpen,
      },
    })),
    ...schema.enums.map<DiagramNodeType>((value) => ({
      id: value.name,
      type: "enum",
      position: positions[value.name] ?? { x: 0, y: 0 },
      data: { value, onOpen },
    })),
  ];
}

/** The prefix of the marker ids of a canvas drawn on its own; a page with several gives each its own. */
export const MARKER_PREFIX = "erk";

/** A canvas's marker prefix from a React `useId()`, made fit for an id inside `url(#…)`. */
export function markerPrefixFor(id: string): string {
  return `${MARKER_PREFIX}-${id.replaceAll(/[^\w-]/gu, "")}`;
}

/**
 * The id of the IE (crow's foot) marker an end is drawn with; React Flow turns it into `url(#id)`.
 * Ids are global to the page, so each canvas names its markers under a prefix of its own: one
 * canvas's edges resolving to another's markers would take that canvas's colours.
 */
export function cardinalityMarker(
  cardinality: Cardinality,
  prefix: string = MARKER_PREFIX,
): string {
  return `${prefix}-${cardinality}`;
}

/**
 * The relations an edge can be drawn for: both ends on a model of the schema, and one edge per id.
 * A relation to a model the schema does not have (one being typed, a model renamed away) has no
 * card to meet; drawn anyway, it would never be routed, and the canvas would wait for it forever.
 */
export function drawableRelations(schema: CanvasSchema): CanvasRelation[] {
  const models = new Set(schema.models.map((model) => model.name));
  const seen = new Set<string>();
  return schema.relations.filter((relation) => {
    if (!models.has(relation.from.model) || !models.has(relation.to.model)) return false;
    if (seen.has(relation.id)) return false;
    seen.add(relation.id);
    return true;
  });
}

/** A dotted link from every enum-typed field to the card that lists the values it may hold. */
function enumEdges(schema: CanvasSchema): readonly Edge[] {
  const names = new Set(schema.enums.map((value) => value.name));
  return schema.models.flatMap((model) =>
    diagramFields(model)
      .filter((field) => field.kind === "enum" && names.has(field.type))
      .map((field) => ({
        id: `${model.name}.${field.name}->${field.type}`,
        source: model.name,
        target: field.type,
        sourceHandle: sourceHandle(field.name),
        targetHandle: targetHandle(MODEL_HANDLE),
        type: "relation",
        selectable: false,
        data: { kind: "enum", caption: [] },
      })),
  );
}

export function buildEdges(
  schema: CanvasSchema,
  markerPrefix: string = MARKER_PREFIX,
): readonly Edge[] {
  const scalarFields = new Map(
    schema.models.map((m) => [m.name, new Set(diagramFields(m).map((field) => field.name))]),
  );
  const hasField = (model: string, field: string) => scalarFields.get(model)?.has(field) ?? false;
  const relations = drawableRelations(schema).map((relation) => {
    // An implicit many-to-many has no column at either end to meet, so both of its ends hang off
    // the card header rather than off a field row — as does any relation naming a field the card
    // does not list.
    const useHeader =
      relation.origin === "implicit-many-to-many" ||
      !hasField(relation.from.model, relation.from.field) ||
      !hasField(relation.to.model, relation.to.field);
    const target = useHeader ? MODEL_HANDLE : relation.to.field;
    return {
      id: relation.id,
      source: relation.from.model,
      target: relation.to.model,
      sourceHandle: sourceHandle(useHeader ? MODEL_HANDLE : relation.from.field),
      targetHandle:
        relation.from.model === relation.to.model ? loopTargetHandle(target) : targetHandle(target),
      type: "relation",
      markerStart: cardinalityMarker(relation.from.cardinality, markerPrefix),
      markerEnd: cardinalityMarker(relation.to.cardinality, markerPrefix),
      data: { relation, kind: relation.origin, caption: edgeCaption(relation) },
    };
  });
  return [...relations, ...enumEdges(schema)];
}

export function highlightEdges(edges: readonly Edge[], selected: readonly string[]): Edge[] {
  const focus = new Set(selected);
  return edges.map((edge) => {
    const touched = focus.has(edge.source) || focus.has(edge.target);
    if (focus.size === 0) return edge;
    return { ...edge, data: { ...edge.data, emphasis: touched ? "highlighted" : "dimmed" } };
  });
}

/** Hands every edge the wire the geometry pass routed for it; null where it has none yet. */
export function withGeometry(
  edges: readonly Edge[],
  geometry: ReadonlyMap<string, EdgeGeometry>,
  wireStyle: WireStyle = "curved",
): Edge[] {
  return edges.map((edge) => ({
    ...edge,
    data: { ...edge.data, geometry: geometry.get(edge.id) ?? null, wireStyle },
  }));
}

/** The cards with the statement's highlight and the open button painted on; nothing moves. */
export function paintNodes(
  nodes: readonly DiagramNodeType[],
  touched: SchemaHighlight | null,
  onOpen: OpenNode,
): DiagramNodeType[] {
  return nodes.map((node) =>
    node.type === "model"
      ? {
          ...node,
          data: { ...node.data, highlight: highlightOf(touched, node.data.model), onOpen },
        }
      : { ...node, data: { ...node.data, onOpen } },
  );
}

/** Where every card is now, as the positions a host keeps and hands back. */
export function positionsOf(nodes: readonly DiagramNodeType[]): LayoutPositions {
  return Object.fromEntries(nodes.map((node) => [node.id, node.position]));
}

/**
 * The diagram as it stands, cards where they are now, in `theme` and the host's colours: what a
 * download draws, so it looks like the canvas it came from.
 */
export function diagramInput(
  schema: CanvasSchema,
  nodes: readonly DiagramNodeType[],
  theme: DiagramTheme,
  palette: Partial<Palette> = {},
  wireStyle: WireStyle = "curved",
): DiagramInput {
  return {
    models: schema.models,
    relations: schema.relations,
    enums: schema.enums,
    positions: positionsOf(nodes),
    theme,
    wireStyle,
    palette,
  };
}

/** The cards moved to `positions`; a card the layout does not place stays where it is. */
export function moveNodes(
  nodes: readonly DiagramNodeType[],
  positions: LayoutPositions,
): DiagramNodeType[] {
  return nodes.map((node) => ({ ...node, position: positions[node.id] ?? node.position }));
}

/** Whether every card is where it was: the same cards, at the same places. */
export function samePositions(a: LayoutPositions, b: LayoutPositions): boolean {
  const names = Object.keys(a);
  return (
    names.length === Object.keys(b).length &&
    names.every((name) => a[name]?.x === b[name]?.x && a[name]?.y === b[name]?.y)
  );
}

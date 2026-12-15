export type Point = { readonly x: number; readonly y: number };

export type Box = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

/** A wire's path: the corners it turns at, from where it leaves a card to where it comes into one. */
export type Route = readonly Point[];

/** Where each block's top-left corner sits on the canvas, by name. */
export type LayoutPositions = Readonly<Record<string, Point>>;

export type DiagramTheme = "light" | "dark";

/**
 * How a wire runs between two cards.
 *
 * - `orthogonal` — along the grid, turning at right angles, round the cards and apart from the
 *   other wires.
 * - `curved` — a smooth curve from one field to the other, level out of one card and level into
 *   the other, the way a node editor draws its wires. Nothing is routed round anything, so a
 *   wire may cross a card or another wire.
 */
export type WireStyle = "orthogonal" | "curved";

/** A block attribute of a model: its key, a unique constraint or an index. */
export type DiagramIndex = {
  readonly type: "id" | "normal" | "unique" | "fulltext";
  readonly fields: readonly string[];
};

export type Cardinality = "zero-one" | "one" | "zero-many" | "many";

/**
 * Where a relation came from, which is what the drawing dashes an edge on.
 *
 * - `inferred` — a real foreign key column. Drawn solid.
 * - `declared` (also read as `relations` or `annotated`) — declared in the schema only, with no
 *   constraint behind it. Drawn dashed.
 * - `implicit-many-to-many` — a join table neither model has a column for. Drawn dashed, off the
 *   card headers.
 */
export type RelationOrigin =
  | "inferred"
  | "declared"
  | "relations"
  | "annotated"
  | "implicit-many-to-many";

/** A field of a model as the drawing shows it. */
export type SchemaField = {
  readonly name: string;
  /** An `object` field is a relation and is not drawn. */
  readonly kind: "scalar" | "object" | "enum" | "unsupported";
  readonly type?: string;
  readonly isList?: boolean;
  readonly isRequired?: boolean;
  readonly isId?: boolean;
  readonly isUnique?: boolean;
  readonly isForeignKey?: boolean;
  readonly documentation?: string | null;
  readonly attributes?: readonly string[];
};

/** A model as the drawing shows it: a card with a row per field. */
export type SchemaModel = {
  readonly name: string;
  readonly dbName?: string | null;
  /** The database schema the table is in; absent for the default one. */
  readonly schema?: string | null;
  readonly primaryKey?: readonly string[] | null;
  readonly fields: readonly SchemaField[];
  readonly indexes?: readonly DiagramIndex[];
};

/** An enum as the drawing shows it: a card with a row per value. */
export type SchemaEnum = {
  readonly name: string;
  readonly dbName?: string | null;
  readonly values: readonly (string | { readonly name: string; readonly dbName?: string | null })[];
};

/** One end of a relation: the field an edge is drawn from or to. */
export type RelationEnd = {
  readonly model: string;
  readonly field?: string;
  readonly cardinality?: Cardinality;
};

/** A relation as the drawing shows it: an edge from a field of one model to a field of another. */
export type SchemaRelation = {
  readonly origin?: RelationOrigin;
  readonly onDelete?: string | null;
  readonly onUpdate?: string | null;
  readonly name?: string | null;
  readonly from: RelationEnd;
  readonly to: RelationEnd;
};

/** What the layout places: the blocks, and which of them the relations tie together. */
export type DiagramSchema = {
  readonly models: readonly SchemaModel[];
  readonly relations: readonly SchemaRelation[];
  readonly enums?: readonly SchemaEnum[];
  /**
   * The attribute prefixes written out under a field. Left out, Drizzle's (`.default(`, …) and
   * Prisma's (`@default(`, `@updatedAt`, `@db.`) are both read.
   */
  readonly notePrefixes?: readonly string[];
};

/** Everything a drawing is made from: the schema, where each block sits, and the theme. */
export type DiagramInput = DiagramSchema & {
  /** Where each block sits; laid out automatically when left out. */
  readonly positions?: LayoutPositions;
  readonly theme?: DiagramTheme;
  /** How the wires run; `curved` when left out. */
  readonly wireStyle?: WireStyle;
};

/** A wire to lay out: where it leaves and where it arrives, and what it says on the way. */
export type WireEnds = {
  readonly source: Point;
  readonly target: Point;
  /** Whether it comes back into the card it left, as a self relation does. */
  readonly loops?: boolean;
  readonly caption?: readonly string[];
};

/** A wire laid out: the corners it turns at, and where its caption stands, if it has one. */
export type LaidWire = {
  readonly points: Point[];
  readonly caption: Box | null;
  /**
   * The wire as an SVG path, when it is not the polyline through `points` (`polylinePath`): a
   * curved wire, whose points are places along the curve.
   */
  readonly path?: string;
};

/** Where each block goes when nobody has placed it. */
export function autoLayout(schema: DiagramSchema): LayoutPositions;
/** The ER diagram as a standalone SVG document; laid out automatically without `positions`. */
export function renderSvg(input: DiagramInput): string;
/** The ER diagram as a PNG, at twice its size unless another scale is given. */
export function renderPng(input: DiagramInput, scale?: number): Buffer;
/** Rasterises an SVG document, at twice its size unless another scale is given. */
export function svgToPng(svg: string, scale?: number): Buffer;
/** A drawing with the font stacks a rasteriser without per-glyph fallback needs. */
export function withRasterFonts(svg: string): string;
/**
 * Every wire laid out and captioned: drawn from field to field as a curve, or, with
 * `style: "orthogonal"`, routed round the cards and drawn apart from the others.
 */
export function layoutWires(
  wires: readonly WireEnds[],
  cards: readonly Box[],
  style?: WireStyle,
): LaidWire[];
/** The SVG path through the points, with a rounded corner wherever it turns. */
export function polylinePath(points: readonly Point[]): string;
/** What an edge says about itself, a line at a time. */
export function edgeCaption(relation: SchemaRelation): string[];
/** A label's width in units of the Latin advance; CJK counts as two. */
export function textUnits(text: string): number;
/** A label cut to the width it may take, ending in an ellipsis. */
export function truncateLabel(text: string, maxWidth: number, advance: number): string;

/** The measures the cards are drawn with, so that a canvas draws what the layout placed. */
export type Measures = {
  /** The pitch of the dots on the canvas; every block sits on it. */
  readonly GRID: number;
  readonly NODE_WIDTH: number;
  readonly ENUM_WIDTH: number;
  readonly NODE_HEADER_HEIGHT: number;
  readonly NODE_ROW_HEIGHT: number;
  /** What a row with a detail line under its name is taller by. */
  readonly NODE_DESCRIPTION_HEIGHT: number;
  readonly NODE_CONSTRAINT_HEIGHT: number;
  readonly NODE_PADDING: number;
  /** How far an edge runs straight out of a card before it may turn. */
  readonly EDGE_OFFSET: number;
  /** How round a wire turns a corner. */
  readonly EDGE_BEND_RADIUS: number;
  /** How far a self relation reaches to the right of its card. */
  readonly SELF_LOOP_GAP: number;
  /** The handle an edge hangs off when there is no field row to meet: the card's header. */
  readonly MODEL_HANDLE: string;
};

/** The measures the cards are drawn with: the constants below, as one object. */
export function measures(): Measures;
export const GRID: number;
export const NODE_WIDTH: number;
export const ENUM_WIDTH: number;
export const NODE_HEADER_HEIGHT: number;
export const NODE_ROW_HEIGHT: number;
export const NODE_DESCRIPTION_HEIGHT: number;
export const NODE_CONSTRAINT_HEIGHT: number;
export const NODE_PADDING: number;
export const EDGE_OFFSET: number;
export const EDGE_BEND_RADIUS: number;
export const SELF_LOOP_GAP: number;
export const MODEL_HANDLE: string;

/** A field's type as a card shows it: `[]` for a list, `?` when nullable. */
export function fieldTypeLabel(field: SchemaField): string;
/**
 * The faint second line of a field row: the notes the drawing does not show another way, then the
 * first line of its documentation. Empty when the field has neither.
 */
export function fieldDetail(field: SchemaField, notePrefixes?: readonly string[]): string;
/** The fields a model's card shows: everything but the relation fields. */
export function diagramFields(model: SchemaModel): SchemaField[];
/** The block attributes a card lists under its fields: the key, what is unique, then the indexes. */
export function diagramConstraints(model: SchemaModel): DiagramIndex[];
/** Every column a unique constraint covers, its own or a composite one's, by name. */
export function uniqueColumns(model: SchemaModel): string[];
/** The height of a model's card: its header, field rows and constraint rows. */
export function nodeHeight(model: SchemaModel, notePrefixes?: readonly string[]): number;
/** The height of an enum's card: its header and a row per value. */
export function enumHeight(value: SchemaEnum): number;
/**
 * The positions a diagram is drawn at: the stored ones win, a block the store does not know is
 * laid out, and a block that left the schema is forgotten.
 */
export function positionsFor(schema: DiagramSchema, stored: LayoutPositions): LayoutPositions;

// The shapes the canvas draws from. Each schema front end (Prisma, Django, Drizzle, ...) maps its
// own model into these. They are er-chart's shapes with nothing left optional that a card reads, so
// whatever fits here is something er-chart lays out and draws as it is.
import type { Palette, Theme } from "./features/theme/index.js";

export type Point = { readonly x: number; readonly y: number };

export type Box = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

/** A wire's path: the corners it turns at, from where it leaves a card to where it comes into one. */
export type Route = readonly Point[];

/** Where a block's top-left corner sits on the canvas. */
export type Position = Point;

export type LayoutPositions = Readonly<Record<string, Position>>;

/** The theme a diagram is drawn in (one of the two palettes). */
export type DiagramTheme = Theme;

export type { Palette } from "./features/theme/index.js";

/** A block-level key or index of a model: a composite id, a unique constraint, an index. */
export type DiagramIndex = {
  readonly type: "id" | "normal" | "unique" | "fulltext";
  readonly fields: readonly string[];
  /** The name the schema gives the index or constraint, when it gives one. */
  readonly name?: string | null;
};

/** What the layout needs of a field to size the row it takes. */
export type DiagramField = {
  readonly kind: string;
  readonly type?: string;
  readonly documentation: string | null;
  readonly attributes?: readonly string[];
};

/** What the layout needs of a model to size its card. */
export type DiagramModel = {
  readonly documentation?: string | null;
  readonly fields: readonly DiagramField[];
  readonly indexes?: readonly DiagramIndex[];
};

/** What the layout needs of an enum to size its card. */
export type DiagramEnum = {
  readonly name: string;
  readonly documentation?: string | null;
  readonly values: readonly unknown[];
};

/** What the layout places: the blocks, and which of them the relations tie together. */
export type DiagramSchema = {
  readonly models: readonly (DiagramModel & { readonly name: string })[];
  readonly relations: readonly {
    readonly from: { readonly model: string };
    readonly to: { readonly model: string };
  }[];
  readonly enums?: readonly DiagramEnum[];
};

export type Cardinality = "zero-one" | "one" | "zero-many" | "many";

/**
 * Where a relation came from, which is what the drawings dash an edge on — not its cardinality.
 *
 * - `inferred` — a real foreign key column. Drawn solid.
 * - `annotated` — declared without a constraint behind it (a Prisma `/// @relation` comment,
 *   Django's `db_constraint=False`, Drizzle's `defineRelations` with no foreign key). Drawn dashed.
 * - `implicit-many-to-many` — the schema keeps the pairs in a join table of its own (Prisma's
 *   implicit many-to-many, Django's `ManyToManyField` without `through`), so neither model has a
 *   column for the other. Drawn dashed, and hung off the card headers rather than off a field row,
 *   because there is no scalar field at either end to point at.
 *
 * So a dashed edge means "nothing in the database enforces this", not "many to many": an
 * explicit many-to-many written as a join model is two `inferred` relations and draws solid,
 * while an `annotated` one-to-many draws dashed.
 */
export type RelationOrigin = "inferred" | "annotated" | "implicit-many-to-many";

/** A field of a model as the drawing shows it. */
export type SchemaField = {
  readonly name: string;
  readonly dbName?: string | null;
  readonly kind: "scalar" | "object" | "enum" | "unsupported";
  readonly type: string;
  readonly isList: boolean;
  readonly isRequired: boolean;
  readonly isId: boolean;
  readonly isUnique?: boolean;
  readonly isForeignKey: boolean;
  readonly documentation: string | null;
  readonly attributes?: readonly string[];
};

/** A model as the drawing shows it: a card with a row per field. */
export type SchemaModel = {
  readonly name: string;
  readonly dbName: string | null;
  readonly documentation?: string | null;
  readonly primaryKey: readonly string[] | null;
  readonly fields: readonly SchemaField[];
  readonly indexes?: readonly DiagramIndex[];
};

/** An enum as the drawing shows it: a card with a row per value. */
export type SchemaEnum = {
  readonly name: string;
  readonly dbName: string | null;
  readonly documentation?: string | null;
  readonly values: readonly { readonly name: string; readonly dbName: string | null }[];
};

/** A relation as the drawing shows it: an edge from a field of one model to a field of another. */
export type SchemaRelation = {
  readonly origin: RelationOrigin;
  readonly onDelete: string | null;
  readonly onUpdate?: string | null;
  readonly name?: string | null;
  readonly from: {
    readonly model: string;
    readonly field: string;
    readonly cardinality: Cardinality;
  };
  readonly to: {
    readonly model: string;
    readonly field: string;
    readonly cardinality: Cardinality;
  };
};

/** Everything a drawing is made from: the schema, where each block sits, and the theme. */
/**
 * How a wire runs between two cards: `orthogonal` along the grid, turning at right angles round
 * the cards; `curved` from one field to the other in a smooth curve, the way a node editor draws
 * its wires.
 */
export type WireStyle = "orthogonal" | "curved";

export type DiagramInput = {
  readonly models: readonly SchemaModel[];
  readonly relations: readonly SchemaRelation[];
  readonly enums?: readonly SchemaEnum[];
  readonly positions: LayoutPositions;
  readonly theme?: DiagramTheme;
  /** How the wires run; `curved` when left out. */
  readonly wireStyle?: WireStyle;
  /** Colours to draw with in place of the theme's own. */
  readonly palette?: Partial<Palette>;
};

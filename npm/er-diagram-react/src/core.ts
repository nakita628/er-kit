// The engine, as the canvas reads it: er-diagram's layout, wires, captions and SVG, under the canvas's
// own stricter types. In a browser er-diagram is its WebAssembly build, and every call crosses into
// it with its arguments as JSON, so what is asked about a field or a model on every render is
// asked once and kept, by the object it was asked about.
import {
  diagramConstraints as constraintsOf,
  diagramFields as fieldsOf,
  fieldDetail as detailOf,
  fieldTypeLabel as typeLabelOf,
  renderSvg,
  uniqueColumns as uniqueOf,
} from "er-diagram";

import type { DiagramField, DiagramIndex, DiagramInput, SchemaField } from "./schema.js";

export {
  autoLayout,
  EDGE_BEND_RADIUS,
  edgeCaption,
  ENUM_WIDTH,
  GRID,
  layoutWires,
  MODEL_HANDLE,
  NODE_CONSTRAINT_HEIGHT,
  NODE_ROW_HEIGHT,
  NODE_WIDTH,
  polylinePath,
  positionsFor,
} from "er-diagram";
export type * from "./schema.js";

/** One answer per object: the engine is asked the first time, and the answer kept beside it. */
function kept<Key extends object, Value>(ask: (key: Key) => Value): (key: Key) => Value {
  const answers = new WeakMap<Key, Value>();
  return (key) => {
    const known = answers.get(key);
    if (known !== undefined) return known;
    const answer = ask(key);
    answers.set(key, answer);
    return answer;
  };
}

type Detailed = Pick<DiagramField, "documentation" | "attributes">;
type Typed = Pick<SchemaField, "type" | "isList" | "isRequired">;
type Listed = { readonly fields: readonly { readonly name: string; readonly kind: string }[] };
type Constrained = { readonly indexes?: readonly DiagramIndex[] };
type Keyed = Constrained & {
  readonly fields: readonly { readonly name: string; readonly isUnique?: boolean }[];
};

const detail = kept((field: Detailed) => detailOf({ name: "", kind: "scalar", ...field }));
const typeLabel = kept((field: Typed) => typeLabelOf({ name: "", kind: "scalar", ...field }));
const shown = kept(
  (model: Listed) =>
    new Set(fieldsOf({ name: "", fields: model.fields.map(asField) }).map((field) => field.name)),
);
const constraints = kept((model: Constrained) =>
  constraintsOf({ name: "", fields: [], indexes: model.indexes ?? [] }),
);
const unique = kept(
  (model: Keyed): ReadonlySet<string> =>
    new Set(
      uniqueOf({
        name: "",
        fields: model.fields.map((field) => ({
          name: field.name,
          kind: "scalar" as const,
          isUnique: field.isUnique === true,
        })),
        indexes: model.indexes ?? [],
      }),
    ),
);

/** What the engine needs of a field to say whether a card shows it. */
function asField(field: { readonly name: string; readonly kind: string }) {
  return { name: field.name, kind: field.kind === "object" ? "object" : "scalar" } as const;
}

/**
 * The faint second line of a field row: the attributes the drawing does not show another way,
 * then the prose of its doc comment. Empty when the field has neither.
 */
export function fieldDetail(field: Detailed): string {
  return detail(field);
}

/** A field's type as a card shows it: `[]` for a list, `?` when nullable. */
export function fieldTypeLabel(field: Typed): string {
  return typeLabel(field);
}

/** The fields a model's card shows: everything but the relation fields. The model's own objects. */
export function diagramFields<
  Field extends { readonly name: string; readonly kind: string },
>(model: { readonly fields: readonly Field[] }): Field[] {
  const names = shown(model);
  return model.fields.filter((field) => names.has(field.name));
}

/** The block attributes a card lists under its fields: the key, what is unique, then the indexes. */
export function diagramConstraints(model: Constrained): DiagramIndex[] {
  return constraints(model);
}

/** Every column a unique constraint covers: its own, and each column of a composite one. */
export function uniqueColumns(model: Keyed): ReadonlySet<string> {
  return unique(model);
}

/** The diagram as a standalone SVG document, as er-diagram draws it for a generator. */
export function renderDiagramSvg(input: DiagramInput): string {
  return renderSvg(input);
}

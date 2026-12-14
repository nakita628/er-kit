// A model's fields and relations, as the studio's tables and panels read them. Pure.
import type { Cardinality, SchemaField, SchemaRelation } from "er-diagram-react";

/** A field with what the studios show beside it: its attributes and the annotations on it. */
export type StudioField = SchemaField & {
  readonly attributes: readonly string[];
  readonly annotations?: readonly string[];
};

/** The fields a search keeps: by name, type, attribute or documentation, ignoring case. */
export function filterFields<F extends StudioField>(
  fields: readonly F[],
  query: string,
): readonly F[] {
  const needle = query.trim().toLowerCase();
  if (needle === "") return fields;
  return fields.filter(
    (field) =>
      field.name.toLowerCase().includes(needle) ||
      field.type.toLowerCase().includes(needle) ||
      field.attributes.some((attribute) => attribute.toLowerCase().includes(needle)) ||
      (field.documentation ?? "").toLowerCase().includes(needle),
  );
}

export const CARDINALITY_LABELS: Readonly<Record<Cardinality, string>> = {
  "zero-one": "0..1",
  one: "1",
  "zero-many": "0..N",
  many: "1..N",
};

/** A relation as seen from one model: the field on its side, the model and field at the other end. */
export type RelationView = {
  readonly id: string;
  readonly field: string;
  readonly cardinality: Cardinality;
  readonly other: {
    readonly model: string;
    readonly field: string;
    readonly cardinality: Cardinality;
  };
  readonly onDelete: string | null;
  readonly manyToMany: boolean;
};

/** Every relation the model takes part in, from its side. */
export function relationsOf(
  model: string,
  relations: readonly (SchemaRelation & { readonly id: string })[],
): RelationView[] {
  return relations.flatMap((relation) => {
    const outgoing = relation.from.model === model;
    if (!outgoing && relation.to.model !== model) return [];
    const near = outgoing ? relation.from : relation.to;
    const far = outgoing ? relation.to : relation.from;
    return [
      {
        id: relation.id,
        field: near.field,
        cardinality: near.cardinality,
        other: { model: far.model, field: far.field, cardinality: far.cardinality },
        onDelete: relation.onDelete,
        manyToMany: relation.origin === "implicit-many-to-many",
      },
    ];
  });
}

/** Every field of every model typed as the enum, as `model.field`. */
export function enumUses(
  models: readonly {
    readonly name: string;
    readonly fields: readonly {
      readonly name: string;
      readonly kind: string;
      readonly type: string;
    }[];
  }[],
  enumeration: string,
): { readonly model: string; readonly field: string }[] {
  return models.flatMap((model) =>
    model.fields
      .filter((field) => field.kind === "enum" && field.type === enumeration)
      .map((field) => ({ model: model.name, field: field.name })),
  );
}

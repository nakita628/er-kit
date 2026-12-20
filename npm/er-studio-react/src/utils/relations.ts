// A model's relations, as the studio's tables and panels read them. Pure.
import type { Cardinality, SchemaRelation } from "er-chart-react";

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

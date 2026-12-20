// The schema as a list of cards, for a canvas too narrow to read a diagram on (a phone): what each
// card says of its relations, and the ids the relations link the cards by. Pure.
import type { CanvasSchema } from "../../types.js";
import { drawableRelations } from "../diagram/graph.js";
import { edgeCaption } from "../engine/engine.js";

/** A relation as a card lists it: the card at its other end, and the way it is spoken. */
export type ListRelation = {
  readonly id: string;
  /**
   * `to`: this model's field points at the other; `from`: the other's points here; `self`: a model
   * pointing at itself; `both`: a many-to-many, whose pairs neither model holds a column for.
   */
  readonly direction: "to" | "from" | "self" | "both";
  readonly other: string;
  /** The field on this model's side, when it has one. */
  readonly field: string;
  readonly caption: readonly string[];
};

/**
 * The relations a model takes part in, as its card lists them: the keys it holds first, its self
 * relations, those that point at it, and its many-to-manys last, in the order the schema gives
 * them. A relation to a model
 * the schema does not have is left out, as on the diagram.
 */
export function relationsOf(schema: CanvasSchema, model: string): ListRelation[] {
  const relations = drawableRelations(schema);
  const self = relations
    .filter((relation) => relation.from.model === model && relation.to.model === model)
    .map((relation) => ({
      id: relation.id,
      direction: "self" as const,
      other: model,
      field: relation.to.field,
      caption: edgeCaption(relation),
    }));
  // The side whose field holds the key is `to` (the foreign key lives there), so a card reads
  // "authorId → User" on Post and "← Post" on User.
  const between = relations.filter(
    (relation) =>
      relation.origin === "implicit-many-to-many" && relation.from.model !== relation.to.model,
  );
  const others = relations.filter((relation) => !between.includes(relation));
  const both = between
    .filter((relation) => relation.from.model === model || relation.to.model === model)
    .map((relation) => ({
      id: relation.id,
      direction: "both" as const,
      other: relation.from.model === model ? relation.to.model : relation.from.model,
      field: relation.from.model === model ? relation.from.field : relation.to.field,
      caption: edgeCaption(relation),
    }));
  const pointing = others
    .filter((relation) => relation.to.model === model && relation.from.model !== model)
    .map((relation) => ({
      id: relation.id,
      direction: "to" as const,
      other: relation.from.model,
      field: relation.to.field,
      caption: edgeCaption(relation),
    }));
  const pointed = others
    .filter((relation) => relation.from.model === model && relation.to.model !== model)
    .map((relation) => ({
      id: relation.id,
      direction: "from" as const,
      other: relation.to.model,
      field: relation.from.field,
      caption: edgeCaption(relation),
    }));
  return [...pointing, ...self, ...pointed, ...both];
}

/** The id a card is linked to by, unique to its canvas: `prefix` keeps two lists on a page apart. */
export function cardAnchor(prefix: string, name: string): string {
  return `${prefix}-card-${name.replaceAll(/[^\w-]/gu, "_")}`;
}

// Where an enum is used: the fields typed as it. Pure.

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

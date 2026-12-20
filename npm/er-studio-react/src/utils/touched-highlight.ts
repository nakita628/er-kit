// What the ER diagram lights up for the models a call touches. Pure.

/**
 * What the ER diagram lights up for the models a call touches: the diagram knows tables and
 * columns by their database names, the call names models and fields. Lowercased, as the canvas's
 * highlight takes them; null to leave every model lit.
 */
export function touchedHighlight(
  touched: readonly { readonly model: string; readonly fields: readonly string[] }[],
  models: readonly {
    readonly name: string;
    readonly dbName: string | null;
    readonly fields: readonly { readonly name: string; readonly dbName?: string | null }[];
  }[],
): ReadonlyMap<string, ReadonlySet<string>> | null {
  const byName = new Map(models.map((model) => [model.name, model]));
  const tables = touched.flatMap(({ model, fields }): [string, ReadonlySet<string>][] => {
    const declared = byName.get(model);
    if (declared === undefined) return [];
    const columns = new Map(
      declared.fields.map((field) => [field.name, field.dbName ?? field.name]),
    );
    return [
      [
        (declared.dbName ?? declared.name).toLowerCase(),
        new Set(fields.map((name) => (columns.get(name) ?? name).toLowerCase())),
      ],
    ];
  });
  return tables.length === 0 ? null : new Map(tables);
}

import type { ReactNode } from "react";
import { LuDot, LuKeyRound, LuLink, LuList, LuTable } from "react-icons/lu";

import type { PaletteEntry } from "../../components/ui/command-palette-view.js";

/** The schema as the palette lists it: its models with their fields, and its enums. */
export type PaletteSchema = {
  readonly models: readonly {
    readonly name: string;
    readonly fields: readonly {
      readonly name: string;
      readonly isId: boolean;
      readonly isForeignKey: boolean;
    }[];
  }[];
  readonly enums: readonly { readonly name: string }[];
};

/** What each kind is called beside its entries: `Table` and `Column` in a SQL-first studio. */
export type EntryLabels = {
  readonly model: string;
  readonly enumeration: string;
  readonly field: string;
};

const LABELS: EntryLabels = { model: "Model", enumeration: "Enum", field: "Field" };

/** Where the host opens each: its own routes. */
export type SchemaRoutes = {
  readonly model: (name: string) => void;
  readonly enumeration: (name: string) => void;
  readonly field: (model: string, field: string) => void;
};

function fieldIcon(field: PaletteSchema["models"][number]["fields"][number]): ReactNode {
  if (field.isId) return <LuKeyRound aria-hidden="true" />;
  return field.isForeignKey ? <LuLink aria-hidden="true" /> : <LuDot aria-hidden="true" />;
}

/**
 * Every model, enum and field of the schema as palette entries, after the host's own pages. The
 * fields come last because they are the many: an empty query opens on the pages, not on
 * `Account.id`. A field is written with its model in front, so `usemail` reaches `User.email` and
 * `email` reaches every model that has one.
 */
export function schemaEntries(
  schema: PaletteSchema | null,
  routes: SchemaRoutes,
  labels: EntryLabels = LABELS,
): PaletteEntry[] {
  const models = schema?.models ?? [];
  return [
    ...models.map((model) => ({
      id: `model:${model.name}`,
      label: model.name,
      kind: labels.model,
      icon: <LuTable aria-hidden="true" />,
      go: () => {
        routes.model(model.name);
      },
    })),
    ...(schema?.enums ?? []).map((value) => ({
      id: `enum:${value.name}`,
      label: value.name,
      kind: labels.enumeration,
      icon: <LuList aria-hidden="true" />,
      go: () => {
        routes.enumeration(value.name);
      },
    })),
    ...models.flatMap((model) =>
      model.fields.map((field) => ({
        id: `field:${model.name}.${field.name}`,
        label: `${model.name}.${field.name}`,
        kind: labels.field,
        icon: fieldIcon(field),
        go: () => {
          routes.field(model.name, field.name);
        },
      })),
    ),
  ];
}

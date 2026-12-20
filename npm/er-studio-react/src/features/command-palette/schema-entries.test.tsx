import { describe, expect, test } from "vite-plus/test";

import { isChord, shortcutLabel } from "@/utils/shortcut.js";

import { schemaEntries } from "./schema-entries.js";

describe("schemaEntries", () => {
  const schema = {
    models: [
      {
        name: "User",
        fields: [
          { name: "id", isId: true, isForeignKey: false },
          { name: "email", isId: false, isForeignKey: false },
        ],
      },
    ],
    enums: [{ name: "Role" }],
  };

  test("lists the models, the enums, then every field under its model", () => {
    const entries = schemaEntries(schema, {
      model: () => undefined,
      enumeration: () => undefined,
      field: () => undefined,
    });
    expect(entries.map((entry) => [entry.label, entry.kind])).toStrictEqual([
      ["User", "Model"],
      ["Role", "Enum"],
      ["User.id", "Field"],
      ["User.email", "Field"],
    ]);
  });

  test("goes where the host routes each, and names the kinds as the host says", () => {
    const went: string[] = [];
    const entries = schemaEntries(
      schema,
      {
        model: (name) => {
          went.push(`model ${name}`);
        },
        enumeration: (name) => {
          went.push(`enum ${name}`);
        },
        field: (model, field) => {
          went.push(`field ${model}.${field}`);
        },
      },
      { model: "Table", enumeration: "Enum", field: "Column" },
    );
    for (const entry of entries) entry.go();
    expect([went, entries[0]?.kind, entries.at(-1)?.kind]).toStrictEqual([
      ["model User", "enum Role", "field User.id", "field User.email"],
      "Table",
      "Column",
    ]);
  });

  test("lists nothing before the schema has loaded", () => {
    expect(
      schemaEntries(null, {
        model: () => undefined,
        enumeration: () => undefined,
        field: () => undefined,
      }),
    ).toStrictEqual([]);
  });
});

describe("the chord", () => {
  test("is written as the platform writes it, and read with Meta or Control", () => {
    expect([shortcutLabel("k", "MacIntel"), shortcutLabel("k", "Linux x86_64")]).toStrictEqual([
      "⌘K",
      "Ctrl K",
    ]);
    expect([
      isChord({ key: "K", metaKey: true, ctrlKey: false }, "k"),
      isChord({ key: "k", metaKey: false, ctrlKey: true }, "k"),
      isChord({ key: "k", metaKey: false, ctrlKey: false }, "k"),
    ]).toStrictEqual([true, true, false]);
  });
});

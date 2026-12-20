// What the SQL editor completes: every table of the schema, and under it its columns. Pure.
import type { Completion } from "@codemirror/autocomplete";
import type { SQLNamespace } from "@codemirror/lang-sql";

import type { EditorTable } from "@/types.js";

/** The completion tree: every table with its columns, each entry carrying its type as the detail. */
export function namespaceOf(tables: readonly EditorTable[]): SQLNamespace {
  return Object.fromEntries(
    tables.map((table) => [
      table.name,
      {
        self: { label: table.name, detail: table.detail, type: "class" } satisfies Completion,
        children: table.columns.map((column): Completion => ({
          label: column.name,
          detail: column.detail,
          type: "property",
        })),
      },
    ]),
  );
}

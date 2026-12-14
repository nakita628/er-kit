// The SQL grammar of the dialect, completing the tables and columns of the schema and the
// keywords — which stay out of the way after a dot, where only a column can follow.
import type { CompletionContext } from "@codemirror/autocomplete";
import {
  keywordCompletionSource,
  MySQL,
  PostgreSQL,
  schemaCompletionSource,
  SQLite,
} from "@codemirror/lang-sql";
import { LanguageSupport } from "@codemirror/language";
import type { Dialect } from "er-sql";

import { namespaceOf } from "../lib/editor.js";
import type { EditorTable } from "../lib/editor.js";

const DIALECTS = { postgresql: PostgreSQL, mysql: MySQL, sqlite: SQLite } as const;

/** The dialect's grammar with the schema's tables and columns to complete; SQLite when unknown. */
export function sqlLanguage(
  dialect: Dialect | null,
  tables: readonly EditorTable[],
): LanguageSupport {
  const chosen = DIALECTS[dialect ?? "sqlite"];
  const schema = schemaCompletionSource({ dialect: chosen, schema: namespaceOf(tables) });
  const keywords = keywordCompletionSource(chosen, true);
  return new LanguageSupport(chosen.language, [
    chosen.language.data.of({ autocomplete: schema }),
    chosen.language.data.of({
      autocomplete: (context: CompletionContext) =>
        context.matchBefore(/\.[\w$]*$/u) === null ? keywords(context) : null,
    }),
  ]);
}

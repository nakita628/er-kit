// What the SQL text names: the table each alias stands for, and the table or column a
// position names. Pure; the CodeMirror extensions carry it into the editor.
import type { EditorTable } from "@/types.js";

import type { TextRange } from "./text-range.js";

/** A name as compared: its quotes off, its case folded. */
export function fold(name: string): string {
  return name.replaceAll(/^["`]|["`]$/gu, "").toLowerCase();
}

const ALIASED =
  /\b(?:from|join|update|into)\s+("[^"]+"|`[^`]+`|[\w$.]+)(?:\s+(?:as\s+)?("[^"]+"|`[^`]+`|(?!on\b|where\b|set\b|left\b|right\b|inner\b|cross\b|join\b|values\b)[a-z_$][\w$]*))?/giu;

/** The table every alias in the text stands for (`FROM users u`, `JOIN "Post" AS p`), by the folded alias. */
export function aliasesOf(
  text: string,
  tables: readonly EditorTable[],
): ReadonlyMap<string, EditorTable> {
  const known = new Map(tables.map((table) => [fold(table.name), table]));
  const aliases = new Map<string, EditorTable>();
  for (const match of text.matchAll(ALIASED)) {
    const table = known.get(fold(match[1] ?? ""));
    if (table === undefined) continue;
    aliases.set(fold(match[1] ?? ""), table);
    if (match[2] !== undefined) aliases.set(fold(match[2]), table);
  }
  return aliases;
}

const WORD = /[\w$]/u;

/** The word around `offset` in a line, as offsets into the line; null between words. */
export function wordAround(line: string, offset: number): TextRange | null {
  let start = offset;
  let end = offset;
  while (start > 0 && WORD.test(line[start - 1] ?? "")) start -= 1;
  while (end < line.length && WORD.test(line[end] ?? "")) end += 1;
  return start === end ? null : { start, end };
}

/** What a position names: a table, a column of one, or nothing the schema knows. */
export type Named =
  | { readonly kind: "table"; readonly table: EditorTable; readonly range: TextRange }
  | {
      readonly kind: "column";
      readonly table: EditorTable;
      readonly column: EditorTable["columns"][number];
      readonly range: TextRange;
    };

/**
 * What the word at `offset` of `line` names: a table, or a column resolved through the alias it is
 * written with (`u.email`) or, bare, through every table the text reads. Ranges are into the line.
 */
export function namedAt(
  text: string,
  line: string,
  offset: number,
  tables: readonly EditorTable[],
): Named | null {
  const word = wordAround(line, offset);
  if (word === null) return null;
  const folded = line.slice(word.start, word.end).toLowerCase();
  const dotted = line[word.start - 1] === ".";
  const qualifier = dotted ? (/[\w$"`]+$/u.exec(line.slice(0, word.start - 1))?.[0] ?? null) : null;
  if (!dotted) {
    const table = tables.find((candidate) => fold(candidate.name) === folded);
    if (table !== undefined) return { kind: "table", table, range: word };
  }
  const aliases = aliasesOf(text, tables);
  const scope =
    qualifier === null
      ? [...new Set(aliases.values())]
      : [
          aliases.get(fold(qualifier)) ??
            tables.find((table) => fold(table.name) === fold(qualifier)),
        ];
  for (const table of scope) {
    const column = table?.columns.find((candidate) => fold(candidate.name) === folded);
    if (table !== undefined && column !== undefined) {
      return { kind: "column", table, column, range: word };
    }
  }
  return null;
}

import { javascript } from "@codemirror/lang-javascript";
import { StandardSQL } from "@codemirror/lang-sql";
import type { Parser } from "@lezer/common";
import type { ReactNode } from "react";

import { highlight } from "../../features/highlight/highlight.js";
import { CODE } from "../../features/styles/classes.js";

type Language = "typescript" | "sql";

const PARSERS: Readonly<Record<Language, Parser>> = {
  typescript: javascript({ typescript: true }).language.parser,
  sql: StandardSQL.language.parser,
};

/** A TypeScript or SQL snippet, coloured by the parser the editors use. Pure. */
export function CodeBlock({
  code,
  language = "typescript",
  className = "",
}: {
  readonly code: string;
  readonly language?: Language;
  readonly className?: string;
}): ReactNode {
  return (
    <pre
      className={`m-0 overflow-auto rounded-lg border border-(--erk-line) bg-(--erk-surface2) px-4 py-3 leading-relaxed text-(--erk-ink) ${CODE} ${className}`.trimEnd()}
    >
      <code>
        {highlight(code, PARSERS[language]).map((token) =>
          token.className === "" ? (
            token.text
          ) : (
            <span key={token.at} className={token.className}>
              {token.text}
            </span>
          ),
        )}
      </code>
    </pre>
  );
}

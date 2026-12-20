import type { StatementAnalysis } from "er-sql";
import { Button } from "@heroui/react";
import type { ReactNode } from "react";
import { LuCopy } from "react-icons/lu";

import { HEADING } from "../../features/styles/classes.js";
import { formatType, rowNoteOf, typesSnippet } from "../../features/types/types.js";

/**
 * The statement's row and parameter types as TypeScript: what a driver hands back for each row,
 * and what the statement binds. Pure: `onCopy` is handed the snippet to put on the clipboard.
 */
export function TypeView({
  statement,
  onCopy,
}: {
  readonly statement: StatementAnalysis;
  readonly onCopy: (snippet: string) => void;
}): ReactNode {
  return (
    <div className="min-h-0 flex-1 overflow-auto p-4">
      <div className="mb-2 flex items-center gap-3">
        <div className={`${HEADING} pb-0`}>Inferred types</div>
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto"
          onPress={() => {
            onCopy(typesSnippet(statement));
          }}
        >
          <LuCopy size={14} aria-hidden="true" />
          Copy
        </Button>
      </div>
      <pre className="m-0 overflow-auto rounded-lg border border-(--erk-line) bg-(--erk-surface2) px-4 py-3 font-(family-name:--erk-font-mono) text-[12.5px] leading-relaxed text-(--erk-ink)">
        <code>
          <span className="text-(--erk-tok-keyword)">type</span>{" "}
          <span className="text-(--erk-tok-definition)">Row</span> = {formatType(statement.rowType)}
          {"\n\n"}
          <span className="text-(--erk-tok-keyword)">type</span>{" "}
          <span className="text-(--erk-tok-definition)">Params</span> ={" "}
          {formatType(statement.paramsType)}
        </code>
      </pre>
      <p className="mt-3 text-[12.5px] text-(--erk-muted)">{rowNoteOf(statement)}</p>
    </div>
  );
}

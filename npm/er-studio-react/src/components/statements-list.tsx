import { Button } from "@heroui/react";
import type { ReactNode } from "react";
import { LuTerminal } from "react-icons/lu";

import { placeholderOf, plural } from "../features/run/run.js";
import type { Dialect, SentStatement } from "../features/run/run.js";
import { CODE, PILL } from "../features/styles/classes.js";
import { CodeBlock } from "./ui/code-block.js";

/** Draws a copy button for a text (`CopyButton`), or nothing. */
export type CopyRenderer = (text: string, what: string) => ReactNode;

function Header({
  statement,
  index,
  text,
  copy,
  onOpen,
}: {
  readonly statement: SentStatement;
  readonly index: number;
  readonly text: string;
  readonly copy?: CopyRenderer;
  readonly onOpen?: (statement: SentStatement) => void;
}) {
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2 text-[12.5px] text-(--erk-muted)">
      <span className="font-bold text-(--erk-ink)">#{index + 1}</span>
      <span>{statement.durationMs} ms</span>
      {statement.rowCount === undefined || statement.rowCount === null ? null : (
        <span>{plural(statement.rowCount, "row", "rows")}</span>
      )}
      {statement.params.length > 0 ? (
        <span>{plural(statement.params.length, "parameter", "parameters")}</span>
      ) : null}
      <span className="ml-auto flex items-center gap-1">
        {copy?.(text, `statement ${index + 1}`)}
        {onOpen === undefined ? null : (
          <Button
            variant="ghost"
            size="sm"
            onPress={() => {
              onOpen(statement);
            }}
          >
            <LuTerminal size={14} aria-hidden="true" />
            Open in SQL
          </Button>
        )}
      </span>
    </div>
  );
}

/**
 * The statements the ORM sent, in order, each with its time, its rows, the values bound to its
 * placeholders, and a way to take it to the SQL page (`onOpen`); laid out a clause per line, or
 * exactly as sent (`asSent`). Pure.
 */
export function StatementsList({
  statements,
  dialect,
  asSent = false,
  copy,
  onOpen,
  empty = "The call sent no statement to the database.",
}: {
  readonly statements: readonly SentStatement[];
  readonly dialect: Dialect | null;
  readonly asSent?: boolean;
  readonly copy?: CopyRenderer;
  readonly onOpen?: (statement: SentStatement) => void;
  readonly empty?: string;
}): ReactNode {
  if (statements.length === 0) return <div className="p-6 text-(--erk-muted)">{empty}</div>;
  return (
    <ol className="m-0 min-h-0 flex-1 list-none overflow-auto p-0">
      {statements.map((statement, index) => {
        const text = asSent ? statement.sql : (statement.formatted ?? statement.sql);
        return (
          // The statements carry no identity of their own; their order is what they are.
          // oxlint-disable-next-line react/no-array-index-key
          <li key={index} className="border-b border-(--erk-line) px-4 py-3">
            <Header
              statement={statement}
              index={index}
              text={text}
              {...(copy === undefined ? {} : { copy })}
              {...(onOpen === undefined ? {} : { onOpen })}
            />
            <CodeBlock
              code={text}
              language="sql"
              className={
                asSent || statement.formatted === undefined ? "break-all whitespace-pre-wrap" : ""
              }
            />
            {statement.params.length > 0 ? (
              <div className={`mt-2 flex flex-wrap gap-1.5 ${CODE}`}>
                {statement.params.map((value, position) => (
                  // The values are positional: the placeholder is their key.
                  <span
                    key={placeholderOf(dialect, position)}
                    className={`${PILL} gap-1.5 border-(--erk-line) bg-(--erk-canvas) text-(--erk-muted)`}
                  >
                    <span className="text-(--erk-ink)">{placeholderOf(dialect, position)}</span>
                    <span className="max-w-[320px] truncate">{JSON.stringify(value)}</span>
                  </span>
                ))}
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

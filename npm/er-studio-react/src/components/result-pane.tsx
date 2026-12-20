import { ResultTable } from "er-data-react";
import type { Theme } from "er-chart-react";
import { Tabs } from "@heroui/react";
import type { ReactNode } from "react";

import { CodeBlock } from "@/components/ui/code-block.js";
import { ModeSwitch } from "@/components/ui/mode-switch.js";
import type { Dialect, RunResult, SentStatement, SqlPreview } from "@/types.js";
import { CODE } from "@/utils/classes.js";
import { tableOf } from "@/utils/result-table.js";
import { runStatus, shownStatements, sqlStatus } from "@/utils/run-status.js";

import { StatementsList } from "./statements-list.js";
import type { CopyRenderer } from "./statements-list.js";

export type ResultTab = "result" | "sql";

const ERROR_BOX = `m-4 rounded-[10px] border border-(--erk-danger)/30 bg-(--erk-danger)/10 p-4 whitespace-pre-wrap text-(--erk-ink) ${CODE}`;

function SqlBody({
  preview,
  dialect,
  asSent,
  copy,
  onOpen,
}: {
  readonly preview: SqlPreview;
  readonly dialect: Dialect | null;
  readonly asSent: boolean;
  readonly copy?: CopyRenderer;
  readonly onOpen?: (statement: SentStatement) => void;
}) {
  const shown = shownStatements(preview);
  if (shown === null) {
    if (preview.note !== null) return <div className="p-6 text-(--erk-muted)">{preview.note}</div>;
    return preview.error === null ? null : <pre className={ERROR_BOX}>{preview.error}</pre>;
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {preview.stale && preview.note !== null ? (
        <div className="border-b border-(--erk-line) bg-(--erk-surface2) px-4 py-1.5 text-[12.5px] text-(--erk-muted)">
          {preview.note}
        </div>
      ) : null}
      <div
        className={`flex min-h-0 flex-1 flex-col transition-opacity ${preview.stale ? "opacity-50" : ""}`}
      >
        <StatementsList
          statements={shown.statements}
          dialect={dialect}
          asSent={asSent}
          {...(copy === undefined ? {} : { copy })}
          {...(onOpen === undefined ? {} : { onOpen })}
        />
      </div>
    </div>
  );
}

function ResultBody({
  error,
  result,
  asJson,
  theme,
  empty,
}: {
  readonly error: string | null;
  readonly result: RunResult | null;
  readonly asJson: boolean;
  readonly theme: Theme;
  readonly empty: string;
}) {
  if (error !== null) return <pre className={ERROR_BOX}>{error}</pre>;
  if (result === null) return <div className="p-6 text-(--erk-muted)">{empty}</div>;
  const table = tableOf(result.result);
  if (table !== null && !asJson) {
    return (
      <ResultTable columns={table.columns} rows={table.rows} theme={theme} fileName="result" />
    );
  }
  return (
    <div className="min-h-0 flex-1 overflow-auto p-4">
      <CodeBlock code={JSON.stringify(result.result ?? null, null, 2)} />
    </div>
  );
}

/**
 * Under a query page's editor, one tab at a time: what the call came back with, as a table or as
 * JSON (or why it was refused), or the SQL the text sends — what a read sends as it is typed, what
 * a write sent once it ran. While the text has a problem, the SQL it last sent stays in view,
 * stepped back. Pure: the tab, the views and the data are the caller's; errors come worded.
 */
export function ResultPane({
  tab,
  onTab,
  result,
  running,
  error,
  asJson,
  onAsJson,
  sql,
  asSent,
  onAsSent,
  dialect,
  copy,
  onOpen,
  theme = "light",
  empty = "Run the call to see what it returns.",
}: {
  readonly tab: ResultTab;
  readonly onTab: (tab: ResultTab) => void;
  readonly result: RunResult | null;
  readonly running: boolean;
  /** Why the run failed, as the host words it. */
  readonly error: string | null;
  readonly asJson: boolean;
  readonly onAsJson: (asJson: boolean) => void;
  readonly sql: SqlPreview;
  readonly asSent: boolean;
  readonly onAsSent: (asSent: boolean) => void;
  readonly dialect: Dialect | null;
  readonly copy?: CopyRenderer;
  readonly onOpen?: (statement: SentStatement) => void;
  readonly theme?: Theme;
  readonly empty?: string;
}): ReactNode {
  const shown = shownStatements(sql);
  const hasTable = result !== null && tableOf(result.result) !== null;
  return (
    <div className="flex min-h-0 min-w-0 flex-col bg-(--erk-canvas) text-(--erk-ink)">
      <div className="flex flex-wrap items-center gap-3 border-b border-(--erk-line) bg-(--erk-surface) px-4 py-1.5 text-[12.5px]">
        <Tabs
          selectedKey={tab}
          onSelectionChange={(key) => {
            onTab(key === "sql" ? "sql" : "result");
          }}
        >
          <Tabs.ListContainer className="w-fit">
            <Tabs.List aria-label="Views of the call">
              <Tabs.Tab id="result">Result</Tabs.Tab>
              <Tabs.Tab id="sql" className="whitespace-nowrap">
                SQL{shown === null ? "" : ` · ${shown.statements.length}`}
              </Tabs.Tab>
            </Tabs.List>
          </Tabs.ListContainer>
        </Tabs>
        {tab === "result" && hasTable ? (
          <ModeSwitch
            modes={["Table", "JSON"]}
            selected={asJson ? "JSON" : "Table"}
            label="Show the result as"
            onSelect={(mode) => {
              onAsJson(mode === "JSON");
            }}
          />
        ) : null}
        {tab === "sql" && shown !== null ? (
          <ModeSwitch
            modes={["Formatted", "As sent"]}
            selected={asSent ? "As sent" : "Formatted"}
            label="Show the SQL"
            onSelect={(mode) => {
              onAsSent(mode === "As sent");
            }}
          />
        ) : null}
        <output
          aria-label={tab === "result" ? "Run status" : "SQL status"}
          className="ml-auto text-(--erk-faint)"
        >
          {tab === "result" ? runStatus(running, result) : sqlStatus(sql, shown)}
        </output>
      </div>
      {tab === "sql" ? (
        <SqlBody
          preview={sql}
          dialect={dialect}
          asSent={asSent}
          {...(copy === undefined ? {} : { copy })}
          {...(onOpen === undefined ? {} : { onOpen })}
        />
      ) : (
        <ResultBody error={error} result={result} asJson={asJson} theme={theme} empty={empty} />
      )}
    </div>
  );
}

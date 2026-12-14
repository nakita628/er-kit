import { CopyButton, ResultPane } from "er-studio-react";
import type { ResultTab, RunResult, SqlPreview } from "er-studio-react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { ReactNode } from "react";

const STATEMENTS = [
  {
    sql: 'SELECT "id", "email", "name" FROM "users" WHERE "role" = $1 ORDER BY "id" LIMIT $2',
    formatted:
      'SELECT "id", "email", "name"\nFROM "users"\nWHERE "role" = $1\nORDER BY "id"\nLIMIT $2',
    params: ["ADMIN", 20],
    durationMs: 3,
    rowCount: 2,
  },
  {
    sql: 'SELECT "id", "title", "authorId" FROM "posts" WHERE "authorId" IN ($1, $2)',
    params: [1, 4],
    durationMs: 2,
    rowCount: 3,
  },
];

const RESULT: RunResult = {
  result: [
    { id: 1, email: "alice@example.com", name: "Alice", posts: [{ id: 10, title: "Hello" }] },
    { id: 4, email: "dave@example.com", name: null, posts: [] },
  ],
  rowCount: 2,
  durationMs: 7,
  statements: STATEMENTS,
};

const PREVIEW: SqlPreview = {
  data: { statements: STATEMENTS, durationMs: 5 },
  error: null,
  note: null,
  stale: false,
  updating: false,
};

function copy(text: string, what: string) {
  return <CopyButton text={text} what={what} />;
}

/** A query page's result pane, as any of the studios fills it: the tab and the views are kept here. */
function QueryResult({
  start,
  failed,
  theme,
}: {
  readonly start: ResultTab;
  readonly failed: boolean;
  readonly theme: "light" | "dark";
}): ReactNode {
  const [tab, setTab] = useState<ResultTab>(start);
  const [asJson, setAsJson] = useState(false);
  const [asSent, setAsSent] = useState(false);
  return (
    <div className="flex h-[calc(100dvh-3rem)] flex-col overflow-hidden rounded-lg border border-(--erk-line)">
      <ResultPane
        tab={tab}
        onTab={setTab}
        result={failed ? null : RESULT}
        running={false}
        error={failed ? "Unknown argument `nme`. Did you mean `name`?" : null}
        asJson={asJson}
        onAsJson={setAsJson}
        sql={PREVIEW}
        asSent={asSent}
        onAsSent={setAsSent}
        dialect="postgresql"
        copy={copy}
        onOpen={() => undefined}
        theme={theme}
      />
    </div>
  );
}

const meta = {
  title: "Query result",
  component: QueryResult,
  args: { start: "result", failed: false, theme: "light" },
  render: (args, context) => (
    <QueryResult {...args} theme={context.globals["theme"] === "dark" ? "dark" : "light"} />
  ),
} satisfies Meta<typeof QueryResult>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Rows: Story = {};

export const Statements: Story = { args: { start: "sql" } };

export const Refused: Story = { args: { failed: true } };

export const RowsPhone: Story = { globals: { viewport: { value: "mobile2", isRotated: false } } };

export const StatementsPhone: Story = {
  args: { start: "sql" },
  globals: { viewport: { value: "mobile2", isRotated: false } },
};

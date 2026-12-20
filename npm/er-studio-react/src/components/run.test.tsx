import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vite-plus/test";

import type { SqlPreview } from "../features/run/run.js";
import { ResultPane } from "./result-pane.js";
import { StatementsList } from "./statements-list.js";

function noop() {
  return undefined;
}

const STATEMENT = {
  sql: 'SELECT "id" FROM "users" WHERE "email" = $1',
  formatted: 'SELECT "id"\nFROM "users"\nWHERE "email" = $1',
  params: ["a@example.com"],
  durationMs: 3,
  rowCount: 1,
};
const PREVIEW: SqlPreview = {
  data: { statements: [STATEMENT], durationMs: 3 },
  error: null,
  note: null,
  stale: false,
  updating: false,
};

describe("StatementsList", () => {
  test("shows each statement with its time, rows and bound values, formatted or as sent", () => {
    const formatted = renderToStaticMarkup(
      <StatementsList statements={[STATEMENT]} dialect="postgresql" />,
    );
    const sent = renderToStaticMarkup(
      <StatementsList statements={[STATEMENT]} dialect="postgresql" asSent />,
    );
    expect([
      formatted.includes("3 ms"),
      formatted.includes("1 row"),
      formatted.includes("$1"),
      formatted.includes("&quot;a@example.com&quot;"),
      formatted.includes("\n"),
      sent.includes("\n"),
    ]).toStrictEqual([true, true, true, true, true, false]);
  });

  test("offers copying and opening only when the host gives the ways", () => {
    const bare = renderToStaticMarkup(<StatementsList statements={[STATEMENT]} dialect="sqlite" />);
    const full = renderToStaticMarkup(
      <StatementsList
        statements={[STATEMENT]}
        dialect="sqlite"
        copy={(_, what) => <i>copy {what}</i>}
        onOpen={noop}
      />,
    );
    expect([
      bare.includes("Open in SQL"),
      full.includes("Open in SQL"),
      full.includes("copy statement 1"),
    ]).toStrictEqual([false, true, true]);
  });
});

describe("ResultPane", () => {
  const props = {
    onTab: noop,
    running: false,
    asJson: false,
    onAsJson: noop,
    sql: PREVIEW,
    asSent: false,
    onAsSent: noop,
    dialect: "postgresql" as const,
  };

  test("asks for a run before there is one, and says why a run failed", () => {
    expect(
      renderToStaticMarkup(<ResultPane {...props} tab="result" result={null} error={null} />),
    ).toContain("Run the call to see what it returns.");
    expect(
      renderToStaticMarkup(
        <ResultPane {...props} tab="result" result={null} error="Unknown argument `nme`" />,
      ),
    ).toContain("Unknown argument `nme`");
  });

  test("shows a value that is not a table as JSON, with the run’s summary", () => {
    const html = renderToStaticMarkup(
      <ResultPane
        {...props}
        tab="result"
        result={{ result: 42, rowCount: null, durationMs: 5, statements: [STATEMENT] }}
        error={null}
      />,
    );
    expect([
      html.includes("one value · 5 ms · 1 statement"),
      html.includes("Show the result as"),
    ]).toStrictEqual([true, false]);
  });

  test("counts the statements on the SQL tab and lists them", () => {
    const html = renderToStaticMarkup(
      <ResultPane {...props} tab="sql" result={null} error={null} />,
    );
    expect([
      html.includes("SQL · 1"),
      html.includes("1 statement · 3 ms"),
      html.includes("Formatted"),
    ]).toStrictEqual([true, true, true]);
  });
});

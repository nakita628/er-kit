import { analyze } from "er-sql";
import type { AnalysisSchema, StatementAnalysis } from "er-sql";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vite-plus/test";

import { ColumnsView } from "./columns-view.js";
import { ParamsPanel } from "./params-panel.js";
import { PlanView } from "./plan-view.js";
import { TypeView } from "./type-view.js";

const SCHEMA: AnalysisSchema = {
  dialect: "sqlite",
  tables: [
    {
      name: "users",
      columns: [
        { name: "id", dataType: "INTEGER", nullable: false },
        { name: "email", dataType: "TEXT", nullable: true },
      ],
    },
  ],
};

function statement(text: string): StatementAnalysis {
  const [first] = analyze(text, SCHEMA).statements;
  if (first === undefined) throw new Error("the text has a statement");
  return first;
}

function noop() {
  return undefined;
}

describe("ColumnsView", () => {
  const select = statement("SELECT id, email AS mail FROM users WHERE id = ?");

  test("lists every result column with its TypeScript type and where it comes from", () => {
    const html = renderToStaticMarkup(<ColumnsView statement={select} />);
    expect([
      html.includes(">mail<"),
      html.includes("string | null"),
      html.includes("users.email"),
    ]).toStrictEqual([true, true, true]);
  });

  test("leads a table to the host only when the host gives somewhere to go", () => {
    expect([
      renderToStaticMarkup(<ColumnsView statement={select} />).includes("<button"),
      renderToStaticMarkup(<ColumnsView statement={select} onOpenTable={noop} />).includes(
        "<button",
      ),
    ]).toStrictEqual([false, true]);
  });

  test("says a write without RETURNING yields no rows", () => {
    expect(
      renderToStaticMarkup(<ColumnsView statement={statement("DELETE FROM users WHERE id = 1")} />),
    ).toContain("A write without RETURNING yields no rows.");
  });
});

describe("ParamsPanel", () => {
  test("draws a field per placeholder, typed by what it stands beside", () => {
    const { parameters } = statement("SELECT * FROM users WHERE id = ? AND email = ?");
    const html = renderToStaticMarkup(
      <ParamsPanel parameters={parameters} inputs={{}} onChange={noop} />,
    );
    expect([
      (html.match(/<input/gu) ?? []).length,
      html.includes('aria-label="Parameter ?1"'),
    ]).toStrictEqual([2, true]);
  });

  test("draws nothing for a statement without placeholders", () => {
    expect(renderToStaticMarkup(<ParamsPanel parameters={[]} inputs={{}} onChange={noop} />)).toBe(
      "",
    );
  });
});

describe("TypeView", () => {
  test("writes Row and Params as TypeScript", () => {
    const html = renderToStaticMarkup(
      <TypeView statement={statement("SELECT id FROM users")} onCopy={noop} />,
    );
    expect(html).toMatch(/Row<\/span> = \{\n {2}id: number\n\}/u);
  });
});

describe("PlanView", () => {
  test("draws the plan as a tree, each step under the one it feeds", () => {
    const html = renderToStaticMarkup(
      <PlanView
        plan={{
          dialect: "sqlite",
          raw: "SCAN users",
          nodes: [
            { id: "1", parent: null, label: "SCAN users", detail: null, cost: null, rows: 10 },
            { id: "2", parent: "1", label: "USE INDEX", detail: "users_pk", cost: 1.5, rows: null },
          ],
        }}
        pending={false}
        error={null}
        onExplain={noop}
      />,
    );
    expect([
      html.includes("sqlite · 2 steps"),
      html.indexOf("SCAN users") < html.indexOf("USE INDEX"),
      html.includes("rows 10"),
    ]).toStrictEqual([true, true, true]);
  });

  test("says what went wrong", () => {
    expect(
      renderToStaticMarkup(
        <PlanView plan={null} pending={false} error="no such table" onExplain={noop} />,
      ),
    ).toContain('role="alert"');
  });
});

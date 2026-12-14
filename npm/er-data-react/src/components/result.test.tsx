import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vite-plus/test";

import { ResultCards } from "./result-cards.js";
import { ResultGrid } from "./result-grid.js";

const COLUMNS = ["id", "email", "name"];
const ROWS = [
  { id: 1, email: "alice@example.com", name: "Alice" },
  { id: 2, email: "bob@example.com", name: null },
];

describe("ResultCards", () => {
  const html = renderToStaticMarkup(
    <ResultCards columns={COLUMNS} rows={ROWS} query="" empty={<p>none</p>} />,
  );

  test("draws a card per row, closed to begin with", () => {
    expect([(html.match(/<details/gu) ?? []).length, html.includes("<details open")]).toStrictEqual(
      [2, false],
    );
  });

  test("reads the first columns on the closed card, and every column inside", () => {
    const [first] = html.split("</details>");
    expect([
      first?.match(/<summary[^>]*>.*<\/summary>/su)?.[0].includes("alice@example.com"),
      first?.match(/<summary[^>]*>.*<\/summary>/su)?.[0].includes("Alice"),
      first?.includes('<dt class="text-[11px] text-(--erk-faint)">name</dt>'),
    ]).toStrictEqual([true, false, true]);
  });

  test("writes NULL faint and in italics", () => {
    expect(html).toContain('<span class="text-(--erk-faint) italic">NULL</span>');
  });

  test("says what it is told to when there is no row", () => {
    expect(
      renderToStaticMarkup(
        <ResultCards columns={COLUMNS} rows={[]} query="" empty={<p>none</p>} />,
      ),
    ).toBe("<p>none</p>");
  });
});

describe("ResultGrid", () => {
  const html = renderToStaticMarkup(
    <ResultGrid
      columns={COLUMNS}
      rows={ROWS}
      query="bob"
      sort={null}
      onSortChange={() => undefined}
      empty={<p>none</p>}
    />,
  );

  test("draws a header per column and a row per row", () => {
    expect([
      (html.match(/role="columnheader"/gu) ?? []).length,
      (html.match(/role="row"/gu) ?? []).length,
    ]).toStrictEqual([3, 3]);
  });

  test("marks the filter’s hits in the cells", () => {
    expect(html).toContain(">bob</mark>");
  });
});

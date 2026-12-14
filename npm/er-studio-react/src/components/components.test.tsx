import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vite-plus/test";

import { DiagnosticsList } from "./diagnostics-list.js";
import { ErrorBand, ErrorChip } from "./error-details.js";
import { ModeSwitch } from "./mode-switch.js";
import { SplitLayout } from "./split-layout.js";

function noop() {
  return undefined;
}

describe("ModeSwitch", () => {
  test("marks the mode in use", () => {
    const html = renderToStaticMarkup(
      <ModeSwitch modes={["table", "json"]} selected="json" onSelect={noop} label="View" />,
    );
    expect([
      html.match(/aria-pressed="true"[^>]*>json/u) !== null,
      html.includes('aria-label="View"'),
    ]).toStrictEqual([true, true]);
  });
});

describe("DiagnosticsList", () => {
  test("lists each problem, repeats too, and nothing when there are none", () => {
    const repeated = {
      severity: "warning" as const,
      message: "unused",
      range: { start: 1, end: 2 },
    };
    const html = renderToStaticMarkup(
      <DiagnosticsList diagnostics={[repeated, repeated]} onPick={noop} />,
    );
    expect([
      (html.match(/<li>/gu) ?? []).length,
      renderToStaticMarkup(<DiagnosticsList diagnostics={[]} onPick={noop} />),
    ]).toStrictEqual([2, ""]);
  });
});

describe("the schema’s error line", () => {
  const props = { error: "Error: boom\nmore", diagnostics: [], onOpenChange: noop };

  test("shows the count and the summary, and the report only when open", () => {
    const closed = renderToStaticMarkup(
      <ErrorBand {...props} open={false} note="Showing the last valid schema" />,
    );
    const open = renderToStaticMarkup(
      <ErrorBand {...props} open note="Showing the last valid schema" />,
    );
    expect([
      closed.includes("1 error"),
      closed.includes("Error: boom"),
      closed.includes("<pre"),
      open.includes("<pre"),
    ]).toStrictEqual([true, true, false, true]);
  });

  test("fits in a header line as a chip", () => {
    expect(renderToStaticMarkup(<ErrorChip {...props} open={false} />)).toContain(
      'aria-expanded="false"',
    );
  });
});

describe("SplitLayout", () => {
  test("shares the room along its direction, with a labelled handle between the panes", () => {
    const html = renderToStaticMarkup(
      <SplitLayout
        direction="row"
        ratio={0.3}
        label="Resize"
        first={<p>a</p>}
        second={<p>b</p>}
        onPointerDown={noop}
        onKeyDown={noop}
        onReset={noop}
      />,
    );
    expect([
      html.includes("grid-template-columns:minmax(0, 0.3fr) 6px minmax(0, 0.7fr)"),
      html.indexOf(">a<") < html.indexOf('aria-label="Resize"'),
    ]).toStrictEqual([true, true]);
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vite-plus/test";

import { MarkedText } from "./marked-text.js";

describe("MarkedText", () => {
  test("marks what the filter matched, and nothing for an empty filter", () => {
    expect([
      renderToStaticMarkup(<MarkedText text="Alice" query="lic" />),
      renderToStaticMarkup(<MarkedText text="Alice" query="" />),
    ]).toStrictEqual([
      '<span>A</span><mark class="rounded-[3px] bg-(--erk-accent-soft) px-px text-(--erk-accent)">lic</mark><span>e</span>',
      "Alice",
    ]);
  });
});

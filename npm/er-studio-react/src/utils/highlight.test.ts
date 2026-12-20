import { javascript } from "@codemirror/lang-javascript";
import { describe, expect, test } from "vite-plus/test";

import { highlight } from "./highlight.js";

describe("highlight", () => {
  const parser = javascript({ typescript: true }).language.parser;

  test("colours each token in the palette, the text unchanged", () => {
    const tokens = highlight("const n = 1 // one", parser);
    expect([
      tokens.map((token) => token.text).join(""),
      tokens.find((token) => token.text === "const")?.className,
      tokens.find((token) => token.text === "1")?.className,
    ]).toStrictEqual(["const n = 1 // one", "text-(--erk-tok-keyword)", "text-(--erk-tok-number)"]);
  });
});

// Code cut into the tokens its parser reads, each with the class it is coloured with: the parsers
// CodeMirror's editors use, coloured in the palette rather than by a stylesheet. Pure.
import type { Parser } from "@lezer/common";
import { highlightCode, tagHighlighter, tags } from "@lezer/highlight";

export type Token = { readonly at: number; readonly text: string; readonly className: string };

const highlighter = tagHighlighter([
  { tag: tags.keyword, class: "text-(--erk-tok-keyword)" },
  { tag: [tags.string, tags.special(tags.string)], class: "text-(--erk-tok-string)" },
  { tag: [tags.number, tags.bool, tags.atom, tags.null], class: "text-(--erk-tok-number)" },
  {
    tag: [tags.typeName, tags.className, tags.definition(tags.typeName)],
    class: "text-(--erk-tok-definition)",
  },
  { tag: tags.definition(tags.variableName), class: "text-(--erk-tok-definition)" },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], class: "text-(--erk-muted) italic" },
  { tag: [tags.punctuation, tags.operator, tags.bracket], class: "text-(--erk-muted)" },
]);

// Past this, the code is plain text: a span per token of a few thousand rows of JSON costs more
// than the colours are worth.
const HIGHLIGHT_LIMIT = 200_000;

/** The code's tokens; one plain token when it is too long to be worth colouring. */
export function highlight(code: string, parser: Parser): Token[] {
  const tokens: Token[] = [];
  const put = (text: string, className: string) => {
    const last = tokens.at(-1);
    tokens.push({ at: last === undefined ? 0 : last.at + last.text.length, text, className });
  };
  if (code.length > HIGHLIGHT_LIMIT) {
    put(code, "");
    return tokens;
  }
  highlightCode(
    code,
    parser.parse(code),
    highlighter,
    (text, classes) => {
      put(text, classes);
    },
    () => {
      put("\n", "");
    },
  );
  return tokens;
}

// The SQL editor drawn in the palette: CodeMirror's own theme, every colour a --erk-*
// custom property, so the editor follows the theme and the host's palette with the rest of the
// page and no stylesheet of its own.
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import type { Extension } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { tags } from "@lezer/highlight";

const mix = (colour: string, percent: number) =>
  `color-mix(in srgb, var(${colour}) ${percent}%, transparent)`;

const editorTheme = EditorView.theme({
  "&": {
    height: "100%",
    fontFamily: "var(--erk-font-mono)",
    fontSize: "12.5px",
    background: "var(--erk-surface)",
    color: "var(--erk-ink)",
  },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { lineHeight: "1.6" },
  ".cm-gutters": {
    background: "var(--erk-surface)",
    color: "var(--erk-faint)",
    borderRight: "1px solid var(--erk-line)",
  },
  ".cm-activeLine": { background: mix("--erk-accent", 6) },
  ".cm-activeLineGutter": { background: mix("--erk-accent", 8) },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": {
    background: `${mix("--erk-accent", 22)} !important`,
  },
  ".cm-cursor, .cm-dropCursor": { borderLeft: "2px solid var(--erk-ink)" },
  ".cm-content": { padding: "8px 0", caretColor: "var(--erk-ink)" },
  ".cm-line": { padding: "0 12px" },
  ".cm-placeholder": { color: "var(--erk-faint)", fontStyle: "italic" },
  ".cm-foldGutter": { color: "var(--erk-faint)" },
  ".cm-foldPlaceholder": {
    background: "var(--erk-accent-soft)",
    border: "1px solid var(--erk-line-strong)",
    color: "var(--erk-accent-text)",
  },
  "&.cm-focused .cm-matchingBracket, .cm-matchingBracket": {
    background: mix("--erk-accent", 14),
    outline: `1px solid ${mix("--erk-accent", 50)}`,
    borderRadius: "2px",
  },
  "&.cm-focused .cm-nonmatchingBracket, .cm-nonmatchingBracket": {
    background: mix("--erk-danger", 18),
  },
  ".cm-selectionMatch": { background: mix("--erk-accent", 12), borderRadius: "2px" },
  ".cm-searchMatch": { background: mix("--erk-warn", 30), borderRadius: "2px" },
  ".cm-searchMatch.cm-searchMatch-selected": { background: mix("--erk-warn", 60) },
  ".cm-panels": {
    background: "var(--erk-surface2)",
    color: "var(--erk-ink)",
    borderBottom: "1px solid var(--erk-line)",
    fontFamily: "var(--erk-font-sans)",
    fontSize: "12px",
  },
  ".cm-panels .cm-textfield": {
    background: "var(--erk-surface)",
    border: "1px solid var(--erk-line-strong)",
    borderRadius: "4px",
    color: "var(--erk-ink)",
    fontFamily: "var(--erk-font-mono)",
  },
  ".cm-panels .cm-button": {
    background: "var(--erk-surface)",
    backgroundImage: "none",
    border: "1px solid var(--erk-line-strong)",
    borderRadius: "4px",
    color: "var(--erk-ink)",
  },
  ".cm-tooltip": {
    background: "var(--erk-surface)",
    border: "1px solid var(--erk-line-strong)",
    color: "var(--erk-ink)",
    borderRadius: "8px",
  },
  ".cm-tooltip-autocomplete": { boxShadow: `0 8px 24px ${mix("--erk-ink", 12)}` },
  ".cm-tooltip-autocomplete ul": { fontFamily: "var(--erk-font-mono)", fontSize: "12.5px" },
  ".cm-tooltip-autocomplete ul li": { padding: "3px 8px", lineHeight: "1.5" },
  ".cm-tooltip-autocomplete ul li[aria-selected]": {
    background: "var(--erk-accent-soft)",
    color: "var(--erk-accent-text)",
  },
  // The kind of each completion, as an IDE draws it: a table, a type, a column, a keyword.
  ".cm-completionIcon": { width: "1.4em", opacity: "0.8" },
  ".cm-completionIcon-class::after": { content: "'▦'", color: "var(--erk-kind-source)" },
  ".cm-completionIcon-type::after": {
    content: "'T'",
    fontSize: "90%",
    color: "var(--erk-tok-definition)",
  },
  ".cm-completionIcon-property::after": { content: "'▪'", color: "var(--erk-kind-output)" },
  ".cm-completionIcon-keyword::after": {
    content: "'K'",
    fontSize: "90%",
    color: "var(--erk-tok-keyword)",
  },
  ".cm-completionDetail": { marginLeft: "0.8em", fontStyle: "normal", color: "var(--erk-muted)" },
  ".cm-completionMatchedText": {
    textDecoration: "none",
    fontWeight: "700",
    color: "var(--erk-accent-text)",
  },
  // The hover over a table or column.
  ".erk-schema-tooltip": {
    padding: "6px 10px",
    fontFamily: "var(--erk-font-mono)",
    fontSize: "12px",
    lineHeight: "1.5",
    whiteSpace: "pre",
  },
  ".erk-schema-tooltip-head": {
    display: "flex",
    gap: "10px",
    alignItems: "baseline",
    marginBottom: "2px",
  },
  ".erk-schema-tooltip-head span": { color: "var(--erk-muted)" },
  // The clause the picked node stands for, and the problems the analysis found.
  ".erk-node-range": { background: mix("--erk-accent", 18), borderRadius: "3px" },
  ".erk-diagnostic-error": {
    textDecoration: "underline wavy var(--erk-danger)",
    textDecorationSkipInk: "none",
  },
  ".erk-diagnostic-warning": {
    textDecoration: "underline wavy var(--erk-warn)",
    textDecorationSkipInk: "none",
  },
  ".erk-diagnostic-info": { textDecoration: "underline dotted var(--erk-faint)" },
});

const highlightStyle = HighlightStyle.define([
  { tag: tags.keyword, color: "var(--erk-tok-keyword)" },
  { tag: tags.comment, color: "var(--erk-muted)", fontStyle: "italic" },
  { tag: [tags.string, tags.special(tags.string)], color: "var(--erk-tok-string)" },
  { tag: [tags.number, tags.bool, tags.atom], color: "var(--erk-tok-number)" },
  { tag: [tags.variableName, tags.propertyName], color: "var(--erk-ink)" },
  { tag: tags.definition(tags.variableName), color: "var(--erk-tok-definition)" },
  { tag: [tags.punctuation, tags.operator], color: "var(--erk-muted)" },
]);

/** The editor's look and its code colours, in the palette. */
export const sqlEditorTheme: Extension = [editorTheme, syntaxHighlighting(highlightStyle)];

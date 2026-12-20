// A stretch of the editor's text, kept inside the document. Pure.

/** A stretch of the text, as offsets. */
export type TextRange = { readonly start: number; readonly end: number };

/** The range kept inside a document of `length` characters, start before end. */
export function clamp(range: TextRange, length: number): TextRange {
  const start = Math.max(0, Math.min(range.start, length));
  const end = Math.max(start, Math.min(range.end, length));
  return { start, end };
}

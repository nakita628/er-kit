// Where a search matched a text: what the marked text and the filters read. Pure.

/** A stretch of text, and whether a search matched it. */
export type MatchRun = { readonly start: number; readonly text: string; readonly matched: boolean };

/**
 * The text split into what a case-insensitive search for `query` matched and what it did not, so a
 * hit in the fourteenth column can be seen rather than hunted for. An empty query matches nothing:
 * the whole page would light up, which says no more than leaving it plain.
 */
export function matchRuns(text: string, query: string): MatchRun[] {
  const needle = query.trim().toLowerCase();
  if (needle === "" || text === "") return [{ start: 0, text, matched: false }];
  // Splitting on the needle leaves the untouched runs; the seam between two of them is a hit.
  const between = text.toLowerCase().split(needle);
  return between.flatMap((part, index) => {
    const start = between
      .slice(0, index)
      .reduce((offset, earlier) => offset + earlier.length + needle.length, 0);
    const hit = start + part.length;
    const plain = { start, text: text.slice(start, hit), matched: false };
    const marked = { start: hit, text: text.slice(hit, hit + needle.length), matched: true };
    // The text after the last seam is trailing, not a hit; an empty run between two hits is not a
    // run at all.
    const last = index === between.length - 1;
    if (part === "") return last ? [] : [marked];
    return last ? [plain] : [plain, marked];
  });
}

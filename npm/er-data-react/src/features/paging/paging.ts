// Where a page of rows sits among all of them. Pure.

/** What the page controls say and where each of them goes. */
export type Page = {
  readonly summary: string;
  readonly hasPrevious: boolean;
  readonly hasNext: boolean;
  readonly previous: number;
  readonly next: number;
  readonly last: number;
};

/** The page starting at row `skip` of `total`, `pageSize` rows long. */
export function pageOf(total: number, skip: number, pageSize: number): Page {
  const from = total === 0 ? 0 : skip + 1;
  const to = Math.min(skip + pageSize, total);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.floor(skip / pageSize) + 1;
  const rows = `${from.toLocaleString()}–${to.toLocaleString()} of ${total.toLocaleString()} ${total === 1 ? "row" : "rows"}`;
  return {
    summary:
      pages > 1 ? `${rows} · page ${page.toLocaleString()} / ${pages.toLocaleString()}` : rows,
    hasPrevious: skip > 0,
    hasNext: to < total,
    previous: Math.max(0, skip - pageSize),
    next: skip + pageSize,
    last: (pages - 1) * pageSize,
  };
}

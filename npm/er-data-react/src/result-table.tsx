import { resolvePalette, themeVariables } from "./theme/index.js";
import type { Palette, Theme } from "./theme/index.js";
import { downloadBlob, NARROW_WIDTH, useWidth, writeClipboard } from "./ui/index.js";
import { toast } from "@heroui/react";
import { memo, useCallback, useMemo, useState } from "react";
import type { NamedExoticComponent, ReactNode } from "react";

import { ResultCards } from "./components/result-cards.js";
import { ResultGrid } from "./components/result-grid.js";
import { ResultToolbar } from "./components/result-toolbar.js";
import type { ResultExport } from "./components/result-toolbar.js";
import { filterRows, sortRows, toCsv, toJson, toTsv } from "./lib/rows.js";
import type { DataRow, RowSort } from "./lib/rows.js";

const NO_PALETTE: Partial<Palette> = {};

export type ResultTableProps = {
  /** The columns, in the order the statement named them. */
  readonly columns: readonly string[];
  readonly rows: readonly DataRow[];
  readonly theme?: Theme;
  readonly palette?: Partial<Palette>;
  /** The downloaded file's name, without the extension. */
  readonly fileName?: string;
  /**
   * Called once rows are copied or downloaded, or could not be: a HeroUI toast unless given. The
   * clipboard gives no sign of its own, and a button that looks like it did nothing is pressed twice.
   */
  readonly onExported?: (outcome: { readonly what: string; readonly ok: boolean }) => void;
  /** `auto` (the default): cards on a narrow table (a phone), a grid on a wide one. */
  readonly view?: "auto" | "grid" | "cards";
  readonly className?: string;
};

function toastOutcome({ what, ok }: { readonly what: string; readonly ok: boolean }) {
  if (ok) toast.success(`${what} copied`);
  else toast.danger(`${what} could not be copied: the browser refused the clipboard.`);
}

function rowCount(count: number) {
  return `${count.toLocaleString()} ${count === 1 ? "row" : "rows"}`;
}

type Exporter = (
  columns: readonly string[],
  rows: readonly DataRow[],
  fileName: string,
) => Promise<string | null>;

/** How the rows are taken away, each way: onto the clipboard (naming what was copied), or into a file. */
const EXPORTERS: Readonly<Record<ResultExport, Exporter>> = {
  "copy-tsv": async (columns, rows) => {
    await writeClipboard(toTsv(columns, rows));
    return rowCount(rows.length);
  },
  "copy-csv": async (columns, rows) => {
    await writeClipboard(toCsv(columns, rows));
    return `${rowCount(rows.length)} (CSV)`;
  },
  "copy-json": async (columns, rows) => {
    await writeClipboard(toJson(columns, rows));
    return `${rowCount(rows.length)} (JSON)`;
  },
  "download-csv": (columns, rows, fileName) => {
    downloadBlob(`${fileName}.csv`, new Blob([toCsv(columns, rows)], { type: "text/csv" }));
    return Promise.resolve(null);
  },
  "download-json": (columns, rows, fileName) => {
    downloadBlob(
      `${fileName}.json`,
      new Blob([toJson(columns, rows)], { type: "application/json" }),
    );
    return Promise.resolve(null);
  },
};

function ResultTableComponent({
  columns,
  rows,
  theme = "light",
  palette = NO_PALETTE,
  fileName = "result",
  onExported = toastOutcome,
  view = "auto",
  className = "",
}: ResultTableProps): ReactNode {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<RowSort | null>(null);
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const shownColumns = useMemo(
    () => columns.filter((column) => !hidden.has(column)),
    [columns, hidden],
  );
  // Filtered over the columns on screen: a hit in a hidden column is a row nobody can see why it
  // was kept. What is shown is what Copy and Download take.
  const shown = useMemo(
    () => sortRows(filterRows(rows, shownColumns, query), sort),
    [rows, shownColumns, query, sort],
  );
  const onExport = useCallback(
    (what: ResultExport) => {
      async function run() {
        try {
          const copied = await EXPORTERS[what](shownColumns, shown, fileName);
          if (copied !== null) onExported({ what: copied, ok: true });
        } catch {
          onExported({ what: rowCount(shown.length), ok: false });
        }
      }
      void run();
    },
    [shownColumns, shown, fileName, onExported],
  );
  const cards = view === "cards" || (view === "auto" && width !== null && width < NARROW_WIDTH);
  const empty = (
    <p className="m-0 px-6 py-8 text-center text-[13px] text-(--erk-muted)">
      {query.trim() === "" ? (
        "No rows."
      ) : (
        <>
          No row matches{" "}
          <span className="font-(family-name:--erk-font-mono) text-(--erk-ink)">{query}</span>.
        </>
      )}
    </p>
  );
  return (
    <div
      ref={ref}
      className={`@container flex size-full min-h-0 flex-col bg-(--erk-canvas) font-(family-name:--erk-font-sans) text-(--erk-ink) ${className}`.trimEnd()}
      style={themeVariables(resolvePalette(theme, palette))}
    >
      <ResultToolbar
        query={query}
        onQueryChange={setQuery}
        shown={shown.length}
        total={rows.length}
        columns={columns}
        hidden={hidden}
        onHiddenChange={setHidden}
        onExport={onExport}
      />
      {width !== null &&
        (cards ? (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <ResultCards columns={shownColumns} rows={shown} query={query} empty={empty} />
          </div>
        ) : (
          <ResultGrid
            columns={shownColumns}
            rows={shown}
            query={query}
            sort={sort}
            onSortChange={setSort}
            empty={empty}
          />
        ))}
    </div>
  );
}

/**
 * The rows a SELECT came back with: filtered as you type (the hits marked), sorted by a click on
 * a header, narrowed to the columns that matter, and copied or downloaded as TSV, CSV or JSON —
 * what is on screen is what is taken. On a narrow table (a phone) the rows are cards that fold
 * shut. It fills its parent; give the parent a height.
 *
 * Stateful (the filter, the sort, the columns shown); the grid, the cards and the toolbar it
 * draws are pure.
 */
export const ResultTable: NamedExoticComponent<ResultTableProps> = memo(ResultTableComponent);

import { toast } from "@heroui/react";
import { useCallback } from "react";

import type { ResultExport } from "@/components/ui/export-menu.js";
import { writeClipboard } from "@/features/clipboard/clipboard.js";
import type { DataRow } from "@/types.js";
import { toCsv, toJson, toTsv } from "@/utils/serialize-rows.js";

import { downloadBlob } from "./download.js";

/** What was copied, and whether the clipboard took it. */
export type ExportOutcome = { readonly what: string; readonly ok: boolean };

/** Says so in a HeroUI toast: what a view does with an outcome when the host does not take it. */
export function toastOutcome({ what, ok }: ExportOutcome): void {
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

/**
 * Takes the rows on screen away, the columns on screen only: onto the clipboard or into a file
 * named `fileName`. `onExported` hears of every copy, and of one the browser refused.
 */
export function useExport(
  columns: readonly string[],
  rows: readonly DataRow[],
  fileName: string,
  onExported: (outcome: ExportOutcome) => void,
): (what: ResultExport) => void {
  return useCallback(
    (what: ResultExport) => {
      async function run() {
        try {
          const copied = await EXPORTERS[what](columns, rows, fileName);
          if (copied !== null) onExported({ what: copied, ok: true });
        } catch {
          onExported({ what: rowCount(rows.length), ok: false });
        }
      }
      void run();
    },
    [columns, rows, fileName, onExported],
  );
}

import { Button, Dropdown } from "@heroui/react";
import type { ReactNode } from "react";
import { LuCopy, LuDownload } from "react-icons/lu";

/** What the rows can be taken away as. */
export type ResultExport = "copy-tsv" | "copy-csv" | "copy-json" | "download-csv" | "download-json";

const EXPORTS: readonly {
  readonly id: ResultExport;
  readonly label: string;
  readonly copy: boolean;
}[] = [
  { id: "copy-tsv", label: "Copy rows", copy: true },
  { id: "copy-csv", label: "Copy rows as CSV", copy: true },
  { id: "copy-json", label: "Copy rows as JSON", copy: true },
  { id: "download-csv", label: "Download CSV", copy: false },
  { id: "download-json", label: "Download JSON", copy: false },
];

function isExport(id: unknown): id is ResultExport {
  return EXPORTS.some((entry) => entry.id === id);
}

/** The ways to take the rows on screen away: copied as TSV, CSV or JSON, or downloaded. Pure. */
export function ExportMenu({
  onExport,
}: {
  readonly onExport: (what: ResultExport) => void;
}): ReactNode {
  return (
    <Dropdown>
      <Button variant="outline">
        <LuCopy size={15} aria-hidden="true" />
        <span className="@max-md:sr-only">Copy</span>
      </Button>
      <Dropdown.Popover placement="bottom end">
        <Dropdown.Menu
          aria-label="Copy or download the rows"
          onAction={(id) => {
            if (isExport(id)) onExport(id);
          }}
        >
          {EXPORTS.map((entry) => (
            <Dropdown.Item key={entry.id} id={entry.id} textValue={entry.label}>
              {entry.copy ? (
                <LuCopy size={14} aria-hidden="true" />
              ) : (
                <LuDownload size={14} aria-hidden="true" />
              )}
              {entry.label}
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

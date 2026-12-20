import { Button } from "@heroui/react";
import type { ReactNode } from "react";

import { errorCount, schemaProblems } from "../../features/schema-error/problems.js";
import type { FileDiagnostic } from "../../features/schema-error/problems.js";
import { CODE } from "../../features/styles/classes.js";

type Props = {
  readonly error: string;
  /** The same errors as the language server places them. */
  readonly diagnostics: readonly FileDiagnostic[];
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
};

function Toggle({ open, onOpenChange }: Pick<Props, "open" | "onOpenChange">) {
  return (
    <Button
      variant="outline"
      size="sm"
      className="shrink-0"
      aria-expanded={open}
      onPress={() => {
        onOpenChange(!open);
      }}
    >
      {open ? "Hide" : "Details"}
    </Button>
  );
}

/**
 * A broken schema as a band across the page: the count and the first error, what the page shows
 * meanwhile, and the whole report under a toggle so the page below keeps its room. Pure.
 */
export function ErrorBand({
  note,
  action,
  ...props
}: Props & { readonly note: string; readonly action?: ReactNode }): ReactNode {
  const { count, summary } = schemaProblems(props);
  return (
    <div
      className="@container border-b border-(--erk-danger)/30 bg-(--erk-danger)/10 text-[13px] text-(--erk-danger)"
      role="alert"
    >
      <div className="flex min-w-0 items-center gap-3 px-3 py-1.5 @2xl:px-6">
        <strong className="shrink-0">{errorCount(count)}</strong>
        <span className="min-w-0 flex-1 truncate text-(--erk-ink)" title={summary}>
          {summary}
        </span>
        <span className="hidden shrink-0 text-(--erk-muted) @3xl:inline">{note}</span>
        {action}
        <Toggle open={props.open} onOpenChange={props.onOpenChange} />
      </div>
      {props.open ? (
        <pre
          className={`m-0 max-h-48 overflow-auto border-t border-(--erk-danger)/30 px-6 py-2 whitespace-pre-wrap text-(--erk-ink) ${CODE}`}
        >
          {props.error}
        </pre>
      ) : null}
    </div>
  );
}

/**
 * A broken schema as a chip for a header line, the whole report dropped over the page on Details
 * rather than pushing it down, so an editor below never moves while typing. Pure.
 */
export function ErrorChip(props: Props): ReactNode {
  const { count, summary } = schemaProblems(props);
  return (
    <span className="relative flex min-w-0 items-center gap-2">
      <span
        className={`max-w-[28rem] min-w-0 truncate rounded-md bg-(--erk-danger)/10 px-2 py-0.5 text-(--erk-danger) ${CODE}`}
        title={summary}
      >
        <strong>{errorCount(count)}</strong> · {summary}
      </span>
      <Toggle open={props.open} onOpenChange={props.onOpenChange} />
      {props.open ? (
        <pre
          className={`absolute top-full right-0 z-20 m-0 mt-2 max-h-72 w-[min(48rem,80vw)] overflow-auto rounded-lg border border-(--erk-danger)/30 bg-(--erk-surface) p-3 whitespace-pre-wrap text-(--erk-ink) shadow-lg ${CODE}`}
        >
          {props.error}
        </pre>
      ) : null}
    </span>
  );
}

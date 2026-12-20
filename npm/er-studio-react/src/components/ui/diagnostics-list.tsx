import type { ReactNode } from "react";
import { LuCircleAlert, LuInfo, LuTriangleAlert } from "react-icons/lu";

import { CODE } from "../../features/styles/classes.js";

export type ListedDiagnostic = {
  readonly severity: "error" | "warning" | "info";
  readonly message: string;
  readonly range: { readonly start: number; readonly end: number } | null;
};

const STYLES = {
  error: { className: "text-(--erk-danger)", icon: LuCircleAlert },
  warning: { className: "text-(--erk-warn)", icon: LuTriangleAlert },
  info: { className: "text-(--erk-muted)", icon: LuInfo },
} as const;

/** A key from what a diagnostic says and where; a repeat takes the count of those before it. */
function keyed(diagnostics: readonly ListedDiagnostic[]) {
  const seen = new Map<string, number>();
  return diagnostics.map((diagnostic) => {
    const base = `${diagnostic.range?.start ?? "-"}:${diagnostic.message}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return { diagnostic, key: count === 0 ? base : `${base}~${count}` };
  });
}

/** What the analysis found wrong, each one a button that points the editor at it. */
export function DiagnosticsList({
  diagnostics,
  onPick,
}: {
  readonly diagnostics: readonly ListedDiagnostic[];
  readonly onPick: (range: ListedDiagnostic["range"]) => void;
}): ReactNode {
  if (diagnostics.length === 0) return null;
  return (
    <ul className="m-0 flex list-none flex-col gap-0.5 border-b border-(--erk-line) bg-(--erk-surface) px-4 py-1.5">
      {keyed(diagnostics).map(({ diagnostic, key }) => {
        const style = STYLES[diagnostic.severity];
        const Icon = style.icon;
        return (
          <li key={key}>
            <button
              type="button"
              className={`flex w-full cursor-pointer items-center gap-2 rounded px-1 py-0.5 text-left hover:bg-(--erk-canvas) ${CODE} ${style.className}`}
              onClick={() => {
                onPick(diagnostic.range);
              }}
            >
              <Icon size={13} aria-hidden="true" className="shrink-0" />
              <span className="min-w-0 truncate">{diagnostic.message}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

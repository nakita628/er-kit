import type { Parameter } from "er-sql";
import type { ReactNode } from "react";

import { defaultParamInput, paramKey } from "../../features/params/params.js";
import { HEADING } from "../../features/styles/classes.js";
import { tsUnion } from "../../features/types/types.js";

/**
 * One field per placeholder, labelled by what the analysis learned of it: its type and where it
 * stands. Pure: what was typed is the caller's, by `paramKey`.
 */
export function ParamsPanel({
  parameters,
  inputs,
  onChange,
}: {
  readonly parameters: readonly Parameter[];
  readonly inputs: Readonly<Record<string, string>>;
  readonly onChange: (key: string, value: string) => void;
}): ReactNode {
  if (parameters.length === 0) return null;
  return (
    <div className="flex flex-wrap items-end gap-3 border-b border-(--erk-line) bg-(--erk-surface2) px-4 py-2">
      <span className={`${HEADING} mb-1 pb-0`}>Parameters</span>
      {parameters.map((parameter) => {
        const key = paramKey(parameter);
        const name = parameter.placeholder === "?" ? `?${parameter.index}` : parameter.placeholder;
        return (
          <label
            key={key}
            aria-label={`Parameter ${name}`}
            className="flex flex-col gap-0.5 text-[9.5px] text-(--erk-muted)"
          >
            <span className="flex gap-1.5 font-(family-name:--erk-font-mono)">
              <span className="text-(--erk-ink)">{name}</span>
              <span
                className={
                  parameter.tsType === "unknown" ? "text-(--erk-faint)" : "text-(--erk-kind-output)"
                }
              >
                {tsUnion(parameter)}
              </span>
              <span className="max-w-[200px] truncate" title={parameter.context}>
                {parameter.context}
              </span>
            </span>
            <input
              className="w-40 rounded border border-(--erk-line-strong) bg-(--erk-surface) px-2 py-1 font-(family-name:--erk-font-mono) text-[12.5px] text-(--erk-ink) outline-none focus:border-(--erk-accent)"
              value={inputs[key] ?? defaultParamInput(parameter)}
              placeholder={parameter.nullable === true ? "NULL" : ""}
              spellCheck={false}
              onChange={(event) => {
                onChange(key, event.target.value);
              }}
            />
          </label>
        );
      })}
    </div>
  );
}

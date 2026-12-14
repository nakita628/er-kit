import type { PlanNode, QueryPlan } from "er-sql";
import { Button } from "@heroui/react";
import type { ReactNode } from "react";
import { LuRefreshCw } from "react-icons/lu";

function PlanTree({
  nodes,
  parent,
  depth,
}: {
  readonly nodes: readonly PlanNode[];
  readonly parent: string | null;
  readonly depth: number;
}) {
  const children = nodes.filter((node) => node.parent === parent);
  if (children.length === 0) return null;
  return (
    <ul className="m-0 list-none p-0">
      {/* Each step answers to the width of the plan: where there is no room for its detail and
          its numbers beside its name, they go on lines of their own under it. */}
      {children.map((node) => (
        <li key={node.id}>
          <div
            className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 border-b border-(--erk-line) py-1.5 pr-4 font-(family-name:--erk-font-mono) text-[12.5px] @xl:flex-nowrap"
            style={{ paddingLeft: `${depth * 18 + 16}px` }}
          >
            <span className="text-(--erk-faint)">{depth === 0 ? "▸" : "└"}</span>
            <span className="min-w-0 flex-1 text-(--erk-ink) @xl:flex-none">{node.label}</span>
            {node.detail === null ? null : (
              <span
                className="order-last w-full min-w-0 pl-[1.5em] break-words text-(--erk-muted) @xl:order-none @xl:w-auto @xl:truncate @xl:pl-0"
                title={node.detail}
              >
                {node.detail}
              </span>
            )}
            <span className="ml-auto flex shrink-0 gap-3 text-[9.5px] text-(--erk-faint)">
              {node.rows === null ? null : <span>rows {node.rows.toLocaleString()}</span>}
              {node.cost === null ? null : <span>cost {node.cost.toLocaleString()}</span>}
            </span>
          </div>
          <PlanTree nodes={nodes} parent={node.id} depth={depth + 1} />
        </li>
      ))}
    </ul>
  );
}

/**
 * The execution plan the database chose, as a tree, with its raw output underneath. Pure: the
 * host runs the EXPLAIN when asked (`onExplain`) and hands the plan back.
 */
export function PlanView({
  plan,
  pending,
  error,
  onExplain,
}: {
  readonly plan: QueryPlan | null;
  readonly pending: boolean;
  readonly error: string | null;
  readonly onExplain: () => void;
}): ReactNode {
  return (
    <div className="@container min-h-0 flex-1 overflow-auto">
      <div className="flex items-center gap-3 border-b border-(--erk-line) bg-(--erk-surface) px-4 py-2">
        <span className="text-[12.5px] text-(--erk-muted)">
          {plan === null
            ? "What the database will do to answer the first statement."
            : `${plan.dialect} · ${plan.nodes.length} ${plan.nodes.length === 1 ? "step" : "steps"}`}
        </span>
        <Button
          variant="outline"
          size="sm"
          className="ml-auto"
          isDisabled={pending}
          onPress={onExplain}
        >
          <LuRefreshCw size={14} aria-hidden="true" />
          Explain
        </Button>
      </div>
      {error === null ? null : (
        <div
          role="alert"
          className="m-4 rounded-lg border border-(--erk-danger)/40 bg-(--erk-danger)/10 px-3 py-2 text-[12.5px] text-(--erk-danger)"
        >
          {error}
        </div>
      )}
      {plan === null ? null : (
        <>
          <PlanTree nodes={plan.nodes} parent={null} depth={0} />
          <details className="px-4 py-3">
            <summary className="cursor-pointer text-[12.5px] text-(--erk-muted)">
              Raw output
            </summary>
            <pre className="mt-2 overflow-auto rounded-lg border border-(--erk-line) bg-(--erk-surface2) px-4 py-3 font-(family-name:--erk-font-mono) text-[12.5px] text-(--erk-ink)">
              {plan.raw}
            </pre>
          </details>
        </>
      )}
    </div>
  );
}

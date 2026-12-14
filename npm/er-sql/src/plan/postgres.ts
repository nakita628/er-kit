import type { PlanNode } from "./model.js";
import { joined, number, recordOf, text } from "./model.js";

type Fields = Readonly<Record<string, unknown>>;

/** A field that holds a list of text (`Sort Key`, `Group Key`), joined; undefined otherwise. */
function list(plan: Fields, key: string) {
  const value = plan[key];
  return Array.isArray(value) && value.every((item) => typeof item === "string")
    ? value.join(", ")
    : undefined;
}

const CONDITIONS = ["Index Cond", "Hash Cond", "Merge Cond", "Join Filter", "Filter"] as const;

function detailOf(plan: Fields) {
  const index = text(plan, "Index Name");
  const sortKey = list(plan, "Sort Key");
  const groupKey = list(plan, "Group Key");
  return joined([
    index === undefined ? null : `using ${index}`,
    ...CONDITIONS.map((key) => {
      const condition = text(plan, key);
      return condition === undefined ? null : `${key}: ${condition}`;
    }),
    sortKey === undefined ? null : `Sort Key: ${sortKey}`,
    groupKey === undefined ? null : `Group Key: ${groupKey}`,
  ]);
}

function labelOf(plan: Fields, nodeType: string) {
  const target = text(plan, "Relation Name") ?? text(plan, "CTE Name");
  const alias = text(plan, "Alias");
  const joinType = text(plan, "Join Type");
  const subplan = text(plan, "Subplan Name");
  const on =
    target === undefined
      ? ""
      : ` on ${target}${alias !== undefined && alias !== target ? ` ${alias}` : ""}`;
  const label = `${nodeType}${on}${joinType === undefined ? "" : ` (${joinType})`}`;
  return subplan === undefined ? label : `${subplan}: ${label}`;
}

function flatten(value: unknown, parent: string | null, id: string): PlanNode[] {
  const plan = recordOf(value);
  const nodeType = plan === null ? undefined : text(plan, "Node Type");
  if (plan === null || nodeType === undefined) return [];
  const children = Array.isArray(plan["Plans"]) ? plan["Plans"] : [];
  return [
    {
      id,
      parent,
      label: labelOf(plan, nodeType),
      detail: detailOf(plan),
      cost: number(plan, "Total Cost") ?? null,
      rows: number(plan, "Actual Rows") ?? number(plan, "Plan Rows") ?? null,
    },
    ...children.flatMap((child: unknown, index) => flatten(child, id, `${id}.${index + 1}`)),
  ];
}

/**
 * PostgreSQL's `EXPLAIN (FORMAT JSON)` document, a tree of `Plan` objects, as the plan's steps,
 * parents first, each with its estimated cost and rows (the actual rows, under ANALYZE). No steps
 * when the document is not a plan.
 */
export function postgresPlan(document: unknown): PlanNode[] {
  if (!Array.isArray(document)) return [];
  return document.flatMap((entry: unknown, index) =>
    flatten(recordOf(entry)?.["Plan"], null, String(index + 1)),
  );
}

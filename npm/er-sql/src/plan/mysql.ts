import type { PlanNode } from "./model.js";
import { bareNode, joined, number, numeric, recordOf, text } from "./model.js";

type Fields = Readonly<Record<string, unknown>>;

/** The keys of MySQL's JSON plan that are operations: every other key is a property of one. */
const OPERATIONS: ReadonlySet<string> = new Set([
  "ordering_operation",
  "grouping_operation",
  "duplicates_removal",
  "windowing",
  "nested_loop",
  "table",
  "query_block",
  "materialized_from_subquery",
  "union_result",
  "query_specifications",
  "subqueries",
  "optimized_away_subqueries",
  "attached_subqueries",
  "buffer_result",
]);

function tableNode(table: Fields, id: string, parent: string | null): PlanNode | null {
  const name = text(table, "table_name");
  if (name === undefined) return null;
  const key = text(table, "key");
  const cost = recordOf(table["cost_info"]);
  return {
    id,
    parent,
    label: `${text(table, "access_type") ?? "scan"} ${name}`,
    detail: joined([
      key === undefined ? null : `key ${key}`,
      text(table, "attached_condition") ?? null,
    ]),
    cost:
      cost === null
        ? null
        : (numeric(text(cost, "prefix_cost")) ?? numeric(text(cost, "read_cost"))),
    rows:
      number(table, "rows_produced_per_join") ?? number(table, "rows_examined_per_scan") ?? null,
  };
}

function blockNode(block: Fields, id: string, parent: string | null): PlanNode {
  const select = number(block, "select_id");
  const cost = recordOf(block["cost_info"]);
  return {
    id,
    parent,
    label: select === undefined ? "query block" : `query block #${select}`,
    detail: text(block, "message") ?? null,
    cost: cost === null ? null : numeric(text(cost, "query_cost")),
    rows: null,
  };
}

/** The operations nested in an object, numbered under `base` (`1.2` → `1.2.1`, `1.2.2`, ...). */
/** The node an operation is drawn as: a table, a query block, or its bare name. */
function nodeOf(record: Fields, id: string, parent: string | null, key: string): PlanNode | null {
  if (key === "table") return tableNode(record, id, parent);
  if (key === "query_block") return blockNode(record, id, parent);
  return bareNode(id, parent, key.replaceAll("_", " "));
}

function children(value: unknown, parent: string | null, base: string): PlanNode[] {
  const record = recordOf(value);
  if (record === null) return [];
  return Object.entries(record)
    .filter(([key, child]) => typeof child === "object" && child !== null && OPERATIONS.has(key))
    .flatMap(([key, child], index) =>
      flatten(child, parent, base === "" ? String(index + 1) : `${base}.${index + 1}`, key),
    );
}

function flatten(value: unknown, parent: string | null, id: string, key: string): PlanNode[] {
  // `nested_loop` and its kin hold one entry per input: the list is the operation, its entries feed it.
  if (Array.isArray(value)) {
    return [
      bareNode(id, parent, key.replaceAll("_", " ")),
      ...value.flatMap((item: unknown, index) => children(item, id, `${id}.${index + 1}`)),
    ];
  }
  const record = recordOf(value);
  if (record === null) return [];
  const node = nodeOf(record, id, parent, key);
  return node === null ? [] : [node, ...children(record, id, id)];
}

/**
 * MySQL's `EXPLAIN FORMAT=JSON` document, nested operation objects, as the plan's steps, parents
 * first, numbered `1`, `1.1`, `1.2`... No steps when the document is not a plan.
 */
export function mysqlPlan(document: unknown): PlanNode[] {
  return children(document, null, "");
}

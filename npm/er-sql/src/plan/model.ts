import type { Dialect } from "../types.js";

/** One step of an execution plan, flattened: its parent is named by id, null for a root. */
export type PlanNode = {
  readonly id: string;
  readonly parent: string | null;
  /** What the step does: `SCAN users`, `Seq Scan on users u`, `ALL users`. */
  readonly label: string;
  /** The rest of what the database says of it: the index, the condition, the keys. */
  readonly detail: string | null;
  readonly cost: number | null;
  readonly rows: number | null;
};

/** An execution plan: its steps, parents first, and the plan as the database printed it. */
export type QueryPlan = {
  readonly dialect: Dialect;
  readonly nodes: readonly PlanNode[];
  readonly raw: string;
};

/** A value read as a record of fields, or null when it is not an object. */
export function recordOf(value: unknown): Readonly<Record<string, unknown>> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : null;
}

/** A field that holds text, or undefined. */
export function text(record: Readonly<Record<string, unknown>>, key: string): string | undefined {
  const value = record[key];
  return typeof value === "string" ? value : undefined;
}

/** A field that holds a finite number, or undefined. */
export function number(record: Readonly<Record<string, unknown>>, key: string): number | undefined {
  const value = record[key];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

/** A number the database wrote as text (`"1.25"`), or null when it is none. */
export function numeric(value: string | undefined): number | null {
  if (value === undefined || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** A step with only what it does known. */
export function bareNode(id: string, parent: string | null, label: string): PlanNode {
  return { id, parent, label, detail: null, cost: null, rows: null };
}

/** The parts that are there, joined with ` · `; null when none is. */
export function joined(parts: readonly (string | null)[]): string | null {
  const present = parts.filter((part) => part !== null);
  return present.length === 0 ? null : present.join(" · ");
}

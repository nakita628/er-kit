// The typing of function calls: what each family of functions gives back.
import type { Expr } from "../ast.js";
import { UNKNOWN, booleanType, nullableOr, numberType, sourcesOf, stringType } from "./context.js";
import type { Context, TypeInfo } from "./context.js";
import {
  BOOLEAN_FUNCTIONS,
  DATE_FUNCTIONS,
  JSON_TYPES,
  NUMBER_FUNCTIONS,
  STRING_FUNCTIONS,
  dateType,
} from "./functions.js";
import type { ColumnSource } from "./model.js";

type CallTyping = {
  readonly ctx: Context;
  readonly name: string;
  readonly args: readonly TypeInfo[];
  readonly sources: readonly ColumnSource[];
  readonly argNullable: boolean | null;
  readonly windowed: boolean;
};

/**
 * The type a call gives back, from its name and its arguments' types. The arguments come typed:
 * the expression typing types them, and this reads them, so the two do not import each other.
 */
export function typeOfCall(
  ctx: Context,
  expr: Extract<Expr, { type: "call" }>,
  args: readonly TypeInfo[],
): TypeInfo {
  const name = expr.name.toLowerCase().split(".").at(-1) ?? "";
  const call: CallTyping = {
    ctx,
    name,
    args,
    sources: sourcesOf(...args),
    argNullable: nullableOr(...args),
    windowed: expr.over !== null,
  };
  return (
    coalescedType(call) ??
    conditionalType(call) ??
    pickedType(call) ??
    aggregatedType(call) ??
    arrayType(call) ??
    jsonType(call) ??
    familyType(call)
  );
}

const COALESCING = new Set(["coalesce", "ifnull", "nvl"]);

/** Whether some, all or none of the arguments may be NULL, for COALESCE: null when unknown. */
function coalescedNullable(args: readonly TypeInfo[]) {
  if (args.length === 0) return null;
  if (args.every((arg) => arg.nullable === true)) return true;
  return args.some((arg) => arg.nullable === false) ? false : null;
}

/** COUNT, COALESCE and its kin, NULLIF. */
function coalescedType(call: CallTyping): TypeInfo | null {
  const { ctx, name, args, sources } = call;
  if (name === "count") return numberType(ctx, false, sources);
  if (COALESCING.has(name) || (name === "isnull" && args.length === 2)) {
    const typed =
      args.find((arg) => arg.tsType !== "null" && arg.tsType !== "unknown") ?? args[0] ?? UNKNOWN;
    return { ...typed, nullable: coalescedNullable(args), sources };
  }
  if (name === "nullif") return { ...(args[0] ?? UNKNOWN), nullable: true, sources };
  return null;
}

/** IIF and IF: the type of the branch that has one. */
function conditionalType(call: CallTyping): TypeInfo | null {
  const { name, args, sources } = call;
  if (name !== "iif" && name !== "if") return null;
  const [, then, otherwise] = args;
  const typed =
    [then, otherwise].find(
      (arg) => arg !== undefined && arg.tsType !== "null" && arg.tsType !== "unknown",
    ) ??
    then ??
    UNKNOWN;
  return {
    ...typed,
    nullable: nullableOr(...[then, otherwise].filter((arg) => arg !== undefined)),
    sources,
  };
}

const PICKING = new Set([
  "min",
  "max",
  "first_value",
  "last_value",
  "lag",
  "lead",
  "nth_value",
  "any_value",
]);

/** MIN, MAX and the window functions that pick one of the values: the type of the value. */
function pickedType(call: CallTyping): TypeInfo | null {
  const { name, args, sources, windowed } = call;
  if (!PICKING.has(name)) return null;
  const first = args[0] ?? UNKNOWN;
  return {
    ...first,
    nullable: !windowed || name === "lag" || name === "lead" ? true : first.nullable,
    sources,
  };
}

const AVERAGING = new Set(["sum", "avg", "stddev", "variance"]);
const RANKING = new Set(["row_number", "rank", "dense_rank", "ntile"]);

/** SUM, AVG and the like, and the ranking window functions. */
function aggregatedType(call: CallTyping): TypeInfo | null {
  const { ctx, name, args, sources } = call;
  if (AVERAGING.has(name)) {
    const first = args[0] ?? UNKNOWN;
    const kept =
      first.tsType === "string" && ctx.dialect !== "sqlite"
        ? first
        : numberType(ctx, true, sources);
    return { ...kept, nullable: true, sources };
  }
  return RANKING.has(name) ? numberType(ctx, false, sources) : null;
}

function arrayType(call: CallTyping): TypeInfo | null {
  const { name, args, sources } = call;
  if (name !== "array_agg" && name !== "array") return null;
  const first = args[0] ?? UNKNOWN;
  return {
    dataType: first.dataType === null ? null : `${first.dataType}[]`,
    tsType: `${first.tsType === "unknown" ? "unknown" : first.tsType}[]`,
    nullable: name === "array_agg",
    sources,
  };
}

const JSON_FUNCTIONS = new Set([
  "json_agg",
  "jsonb_agg",
  "json_object",
  "json_build_object",
  "jsonb_build_object",
  "to_json",
  "to_jsonb",
  "row_to_json",
  "json_extract",
  "json",
]);

function jsonType(call: CallTyping): TypeInfo | null {
  const { ctx, name, sources, argNullable } = call;
  if (!JSON_FUNCTIONS.has(name)) return null;
  return {
    dataType: JSON_TYPES[ctx.dialect],
    tsType: ctx.dialect === "sqlite" ? "string" : "unknown",
    nullable: argNullable,
    sources,
  };
}

/** A function of a known family: numbers, booleans, dates, strings; anything else is unknown. */
function familyType(call: CallTyping): TypeInfo {
  const { ctx, name, args, sources, argNullable } = call;
  if (NUMBER_FUNCTIONS.has(name)) return numberType(ctx, argNullable, sources);
  if (BOOLEAN_FUNCTIONS.has(name)) return booleanType(ctx, argNullable, sources);
  // Without arguments (`now()`) there is nothing to be NULL.
  const nullable = args.length === 0 ? false : argNullable;
  if (DATE_FUNCTIONS.has(name)) return dateType(ctx, nullable, sources);
  if (STRING_FUNCTIONS.has(name)) return stringType(ctx, nullable, sources);
  return { ...UNKNOWN, nullable: argNullable, sources };
}

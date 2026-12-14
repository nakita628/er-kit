// A SQL analyzer for an ER schema, written by hand (no parser library): each statement's result
// columns with their types and nullability, the tables and columns it touches, its parameters,
// its data flow, and the mistakes in it — from the SQL text and the schema alone, with no database.
// hekireki and drizzler each kept a copy of it; this is the one copy. It runs anywhere — a server,
// a browser, a worker — with no Node, no DOM and no other package.
export { analyze } from "./analyze.js";
export type * from "./analyze.js";
export { paramsByStatement } from "./params.js";
export { placeholder, qualifiedName, quoteIdentifier, stringLiteral } from "./identifier.js";
export { splitStatements, splitTopLevel } from "./split.js";
export { toTsType } from "./types.js";
export type { Dialect } from "./types.js";
export type { PlanNode, QueryPlan } from "./plan/model.js";
export { mysqlPlan } from "./plan/mysql.js";
export { explainStatement, planOf } from "./plan/plan.js";
export { postgresPlan } from "./plan/postgres.js";
export { sqlitePlan } from "./plan/sqlite.js";

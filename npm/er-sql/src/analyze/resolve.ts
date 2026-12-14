import type { Range } from "../ast.js";
// Column resolution: a name, qualified or not, found through the scopes of the query.
import type { Context, Relation, Resolved, Scope, TypeInfo } from "./context.js";
import { UNKNOWN, warn } from "./context.js";

function findRelationByKey(scope: Scope | null, key: string): Relation | null {
  if (scope === null) return null;
  return (
    scope.relations.find((relation) => relation.key === key) ?? findRelationByKey(scope.outer, key)
  );
}

export function findRelation(scope: Scope | null, qualifier: string): Relation | null {
  const key = qualifier.toLowerCase();
  const exact = findRelationByKey(scope, key);
  if (exact !== null || !key.includes(".")) return exact;
  // `schema.table.column`, as Prisma Client writes every reference (`main`.`User`.`id`,
  // "public"."User"."id"): the table is the last part of the qualifier.
  return findRelationByKey(scope, key.split(".").at(-1) ?? key);
}

// The columns of a relation by lowercased name, the first of a name winning as a scan would,
// kept by the column list: a relation copied for an outer join shares the list, and the index.
const columnIndexes = new WeakMap<readonly Resolved[], ReadonlyMap<string, Resolved>>();

export function columnOf(relation: Relation, name: string): Resolved | null {
  const known = columnIndexes.get(relation.columns);
  const index =
    known ??
    relation.columns.reduce((map, column) => {
      const key = column.name.toLowerCase();
      return map.has(key) ? map : map.set(key, column);
    }, new Map<string, Resolved>());
  if (known === undefined) columnIndexes.set(relation.columns, index);
  return index.get(name.toLowerCase()) ?? null;
}

function fromRelation(relation: Relation, name: string): TypeInfo {
  relation.used.add(name);
  const column = columnOf(relation, name);
  if (column !== null) {
    return { ...column, nullable: relation.outerNullable ? true : column.nullable };
  }
  return {
    ...UNKNOWN,
    nullable: relation.outerNullable ? true : null,
    sources: relation.tableName === null ? [] : [{ table: relation.tableName, column: name }],
  };
}

/** The column a reference names, found in the nearest scope that has it. */
export function resolveColumn(
  ctx: Context,
  scope: Scope,
  qualifier: string | null,
  name: string,
  range: Range,
  aliases: ReadonlyMap<string, TypeInfo> | null,
): TypeInfo {
  if (qualifier !== null) {
    const relation = findRelation(scope, qualifier);
    if (relation === null) {
      warn(ctx, `"${qualifier}" is not a table or alias in scope`, range);
      return UNKNOWN;
    }
    if (relation.known && columnOf(relation, name) === null) {
      warn(ctx, `"${relation.display}" has no column "${name}"`, range);
    }
    return fromRelation(relation, name);
  }
  const aliased = aliases?.get(name.toLowerCase());
  if (aliased !== undefined) return aliased;
  const search = (current: Scope | null): TypeInfo | null => {
    if (current === null) return null;
    const lower = name.toLowerCase();
    const holders = current.relations.filter((relation) => columnOf(relation, lower) !== null);
    const first = holders[0];
    if (first !== undefined) {
      if (holders.length > 1) {
        warn(
          ctx,
          `"${name}" is ambiguous: it is a column of ${holders.map((relation) => `"${relation.display}"`).join(" and ")}`,
          range,
        );
      }
      return fromRelation(first, name);
    }
    const unknowns = current.relations.filter((relation) => !relation.known);
    const only = unknowns[0];
    if (only !== undefined && unknowns.length === 1 && current.relations.length === 1) {
      return fromRelation(only, name);
    }
    if (unknowns.length > 0) return { ...UNKNOWN };
    return search(current.outer);
  };
  const found = search(scope);
  if (found !== null) return found;
  if (scope.relations.length > 0 || scope.outer !== null) {
    warn(ctx, `Unknown column "${name}"`, range);
  }
  return UNKNOWN;
}

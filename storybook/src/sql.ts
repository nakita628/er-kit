import { analyze } from "er-sql";
import type { AnalysisSchema, QueryPlan, StatementAnalysis } from "er-sql";
import type { EditorTable } from "er-sql-react";

/** A small blog, as the SQL analyzer reads it. */
const SCHEMA: AnalysisSchema = {
  dialect: "postgresql",
  tables: [
    {
      name: "users",
      columns: [
        { name: "id", dataType: "integer", nullable: false },
        { name: "email", dataType: "text", nullable: false },
        { name: "name", dataType: "text", nullable: true },
      ],
    },
    {
      name: "posts",
      columns: [
        { name: "id", dataType: "integer", nullable: false },
        { name: "author_id", dataType: "integer", nullable: false },
        { name: "title", dataType: "text", nullable: false },
        { name: "published", dataType: "boolean", nullable: false },
      ],
    },
  ],
};

/** The same tables, as the editor completes and explains them. */
export const TABLES: readonly EditorTable[] = SCHEMA.tables.map((table) => ({
  name: table.name,
  detail: table.name === "users" ? "User" : "Post",
  columns: table.columns.map((column) => ({
    name: column.name,
    detail: `${column.dataType}${column.nullable ? " | null" : ""}`,
  })),
}));

export const SELECT = `SELECT u.name, count(p.id) AS posts
FROM users u
LEFT JOIN posts p ON p.author_id = u.id AND p.published = $1
WHERE u.email LIKE $2
GROUP BY u.name
ORDER BY posts DESC
LIMIT 10`;

export const UPDATE = `UPDATE posts SET title = $1 WHERE id = $2 RETURNING id, title`;

export function statementOf(text: string): StatementAnalysis {
  const [first] = analyze(text, SCHEMA).statements;
  if (first === undefined) throw new Error("the text has a statement");
  return first;
}

/** A plan as PostgreSQL gives it for SELECT, flattened. */
export const PLAN: QueryPlan = {
  dialect: "postgresql",
  nodes: [
    { id: "1", parent: null, label: "Limit", detail: null, cost: 42.1, rows: 10 },
    {
      id: "1.1",
      parent: "1",
      label: "Sort",
      detail: "Sort Key: (count(p.id)) DESC",
      cost: 42,
      rows: 120,
    },
    {
      id: "1.1.1",
      parent: "1.1",
      label: "HashAggregate",
      detail: "Group Key: u.name",
      cost: 38.5,
      rows: 120,
    },
    {
      id: "1.1.1.1",
      parent: "1.1.1",
      label: "Hash Join on posts p (Right)",
      detail: "Hash Cond: (p.author_id = u.id)",
      cost: 30.2,
      rows: 400,
    },
    {
      id: "1.1.1.1.1",
      parent: "1.1.1.1",
      label: "Seq Scan on posts p",
      detail: "Filter: published",
      cost: 12,
      rows: 400,
    },
    {
      id: "1.1.1.1.2",
      parent: "1.1.1.1",
      label: "Seq Scan on users u",
      detail: "Filter: (email ~~ '%@example.com')",
      cost: 8.5,
      rows: 120,
    },
  ],
  raw: '[ { "Plan": { "Node Type": "Limit", ... } } ]',
};

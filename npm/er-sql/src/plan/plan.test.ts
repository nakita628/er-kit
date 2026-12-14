import { describe, expect, test } from "vite-plus/test";

import type { Dialect } from "../types.js";
import { mysqlPlan } from "./mysql.js";
import { explainStatement, planOf } from "./plan.js";
import { postgresPlan } from "./postgres.js";
import { sqlitePlan } from "./sqlite.js";

// The tests drizzler and hekireki kept for their copies, run against the merged parsers through
// their old shapes.
function makeSqlitePlan(input: { readonly rows: readonly unknown[] }) {
  return sqlitePlan(input.rows);
}

function makePostgresPlan(input: { readonly document: unknown }) {
  return { nodes: postgresPlan(input.document) };
}

function makeMysqlPlan(input: { readonly document: unknown }) {
  return { nodes: mysqlPlan(input.document) };
}

function makePlan(input: {
  readonly dialect: Dialect;
  readonly rows: readonly Record<string, unknown>[];
  readonly document: unknown;
}) {
  const column = input.dialect === "postgresql" ? "QUERY PLAN" : "EXPLAIN";
  return planOf(
    input.dialect,
    input.dialect === "sqlite" ? input.rows : [{ [column]: input.document }],
  );
}

describe("makeSqlitePlan", () => {
  test("flattens EXPLAIN QUERY PLAN rows with their parents and indents the raw text", () => {
    expect(
      makeSqlitePlan({
        rows: [
          { id: 3, parent: 0, notused: 0, detail: "SCAN u" },
          {
            id: 8,
            parent: 3,
            notused: 0,
            detail: "SEARCH p USING INDEX posts_user_id (user_id=?)",
          },
          { id: 12, parent: 0, notused: 0, detail: "USE TEMP B-TREE FOR ORDER BY" },
          { nope: true },
        ],
      }),
    ).toStrictEqual({
      nodes: [
        { id: "3", parent: null, label: "SCAN u", detail: null, cost: null, rows: null },
        {
          id: "8",
          parent: "3",
          label: "SEARCH p USING INDEX posts_user_id (user_id=?)",
          detail: null,
          cost: null,
          rows: null,
        },
        {
          id: "12",
          parent: null,
          label: "USE TEMP B-TREE FOR ORDER BY",
          detail: null,
          cost: null,
          rows: null,
        },
      ],
      raw: "SCAN u\n  SEARCH p USING INDEX posts_user_id (user_id=?)\nUSE TEMP B-TREE FOR ORDER BY",
    });
  });
});

describe("makePostgresPlan", () => {
  test("flattens the Plan tree parents first, with cost, rows and conditions", () => {
    const document = [
      {
        Plan: {
          "Node Type": "Hash Join",
          "Join Type": "Left",
          "Total Cost": 40.5,
          "Plan Rows": 100,
          "Hash Cond": "(p.user_id = u.id)",
          Plans: [
            {
              "Node Type": "Seq Scan",
              "Relation Name": "posts",
              Alias: "p",
              "Total Cost": 10,
              "Plan Rows": 400,
              Filter: "(published = 1)",
            },
            {
              "Node Type": "Hash",
              "Total Cost": 5,
              "Plan Rows": 3,
              Plans: [
                {
                  "Node Type": "Seq Scan",
                  "Relation Name": "users",
                  Alias: "users",
                  "Total Cost": 1,
                  "Plan Rows": 3,
                },
              ],
            },
          ],
        },
      },
    ];
    expect(makePostgresPlan({ document }).nodes).toStrictEqual([
      {
        id: "1",
        parent: null,
        label: "Hash Join (Left)",
        detail: "Hash Cond: (p.user_id = u.id)",
        cost: 40.5,
        rows: 100,
      },
      {
        id: "1.1",
        parent: "1",
        label: "Seq Scan on posts p",
        detail: "Filter: (published = 1)",
        cost: 10,
        rows: 400,
      },
      { id: "1.2", parent: "1", label: "Hash", detail: null, cost: 5, rows: 3 },
      { id: "1.2.1", parent: "1.2", label: "Seq Scan on users", detail: null, cost: 1, rows: 3 },
    ]);
  });

  test("yields no steps for a shape it does not know", () => {
    expect(makePostgresPlan({ document: undefined }).nodes).toStrictEqual([]);
    expect(makePostgresPlan({ document: { Plan: "no" } }).nodes).toStrictEqual([]);
  });
});

describe("makePlan", () => {
  test("reads each dialect’s plan", () => {
    expect(
      makePlan({ dialect: "postgresql", rows: [], document: [{ Plan: { "Node Type": "Result" } }] })
        .nodes,
    ).toStrictEqual([
      { id: "1", parent: null, label: "Result", detail: null, cost: null, rows: null },
    ]);
    expect(
      makePlan({
        dialect: "sqlite",
        rows: [{ id: 2, parent: 0, notused: 0, detail: "SCAN users" }],
        document: null,
      }).nodes,
    ).toStrictEqual([
      { id: "2", parent: null, label: "SCAN users", detail: null, cost: null, rows: null },
    ]);
  });
});

describe("makeMysqlPlan", () => {
  test("flattens query blocks, nested loops and table accesses", () => {
    const document = {
      query_block: {
        select_id: 1,
        cost_info: { query_cost: "2.50" },
        nested_loop: [
          {
            table: {
              table_name: "u",
              access_type: "ALL",
              rows_examined_per_scan: 3,
              cost_info: { prefix_cost: "0.55" },
            },
          },
          {
            table: {
              table_name: "p",
              access_type: "ref",
              key: "posts_user_id",
              rows_produced_per_join: 4,
              attached_condition: "(p.published = 1)",
            },
          },
        ],
      },
    };
    expect(makeMysqlPlan({ document }).nodes).toStrictEqual([
      { id: "1", parent: null, label: "query block #1", detail: null, cost: 2.5, rows: null },
      { id: "1.1", parent: "1", label: "nested loop", detail: null, cost: null, rows: null },
      { id: "1.1.1.1", parent: "1.1", label: "ALL u", detail: null, cost: 0.55, rows: 3 },
      {
        id: "1.1.2.1",
        parent: "1.1",
        label: "ref p",
        detail: "key posts_user_id · (p.published = 1)",
        cost: null,
        rows: 4,
      },
    ]);
  });
});

describe("planOf", () => {
  test("parses the document when the driver hands it back as JSON text, as MySQL does", () => {
    const plan = planOf("mysql", [{ EXPLAIN: '{"query_block":{"select_id":1}}' }]);
    expect([plan.nodes.map((node) => node.label), plan.raw]).toStrictEqual([
      ["query block #1"],
      '{\n  "query_block": {\n    "select_id": 1\n  }\n}',
    ]);
  });

  test("shows text that is not JSON as it came, with no steps", () => {
    expect(planOf("postgresql", [{ "QUERY PLAN": "not json" }])).toStrictEqual({
      dialect: "postgresql",
      nodes: [],
      raw: "not json",
    });
  });

  test("is empty when the statement returned nothing", () => {
    expect(planOf("mysql", []).nodes).toStrictEqual([]);
  });

  test("reads a SQLite id the driver wrote as text", () => {
    expect(planOf("sqlite", [{ id: "2", parent: "0", detail: "SCAN users" }]).nodes[0]?.id).toBe(
      "2",
    );
  });

  test("survives a parent loop in rows that are not a plan", () => {
    expect(
      sqlitePlan([
        { id: 1, parent: 2, detail: "a" },
        { id: 2, parent: 1, detail: "b" },
      ]).raw,
    ).toBe("    a\n    b");
  });
});

describe("explainStatement", () => {
  test("asks each database for a plan a program can read, dropping a trailing semicolon", () => {
    expect([
      explainStatement("postgresql", "SELECT 1;"),
      explainStatement("mysql", " SELECT 1 "),
      explainStatement("sqlite", "SELECT 1"),
    ]).toStrictEqual([
      "EXPLAIN (FORMAT JSON) SELECT 1",
      "EXPLAIN FORMAT=JSON SELECT 1",
      "EXPLAIN QUERY PLAN SELECT 1",
    ]);
  });
});

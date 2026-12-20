import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vite-plus/test";

import { ViewSwitch } from "@/components/ui/view-switch.js";
import type { SchemaField } from "@/schema.js";
import type { CanvasSchema } from "@/types.js";

import { SchemaList } from "./schema-list.js";

function field(name: string, extra: Partial<SchemaField> = {}): SchemaField {
  return {
    name,
    kind: "scalar",
    type: "Int",
    isList: false,
    isRequired: true,
    isId: false,
    isForeignKey: false,
    documentation: null,
    ...extra,
  };
}

const SCHEMA: CanvasSchema = {
  models: [
    { name: "User", dbName: "users", primaryKey: null, fields: [field("id", { isId: true })] },
    {
      name: "Post",
      dbName: null,
      primaryKey: null,
      fields: [field("id", { isId: true }), field("authorId", { isForeignKey: true })],
    },
  ],
  enums: [{ name: "Role", dbName: null, values: [{ name: "ADMIN", dbName: null }] }],
  relations: [
    {
      id: "Post.authorId->User.id",
      origin: "inferred",
      onDelete: null,
      from: { model: "User", field: "id", cardinality: "one" },
      to: { model: "Post", field: "authorId", cardinality: "zero-many" },
    },
  ],
};

function list(onOpen: (() => void) | null = null) {
  return renderToStaticMarkup(<SchemaList schema={SCHEMA} onOpen={onOpen} anchorPrefix="erk-t" />);
}

describe("SchemaList", () => {
  test("draws a card that folds shut per model and per enum, closed to begin with", () => {
    const html = list();
    expect([
      (html.match(/<details/gu) ?? []).length,
      html.includes("<details open"),
      html.includes('id="erk-t-card-User"'),
      html.includes('id="erk-t-card-Role"'),
    ]).toStrictEqual([3, false, true, true]);
  });

  test("counts what a card holds on its closed header", () => {
    const html = list();
    expect([
      html.includes(">1 field<"),
      html.includes(">2 fields<"),
      html.includes(">1 value<"),
    ]).toStrictEqual([true, true, true]);
  });

  test("links each relation to the card at its other end", () => {
    const html = list();
    expect([
      html.includes('href="#erk-t-card-User"'),
      html.includes('href="#erk-t-card-Post"'),
    ]).toStrictEqual([true, true]);
  });

  test("offers to open a card only when there is something to open", () => {
    expect([
      list().includes("Open User"),
      list(() => undefined).includes("Open User"),
    ]).toStrictEqual([false, true]);
  });

  test("says so when there is nothing to list", () => {
    expect(
      renderToStaticMarkup(
        <SchemaList
          schema={{ models: [], enums: [], relations: [] }}
          onOpen={null}
          anchorPrefix="erk-t"
        />,
      ),
    ).toContain("No models yet.");
  });
});

describe("ViewSwitch", () => {
  test("presses the view shown", () => {
    const html = renderToStaticMarkup(<ViewSwitch view="list" onChange={() => undefined} />);
    expect([
      html.match(/aria-pressed="true"[^>]*>(?:<svg[^>]*>.*?<\/svg>)?List/su) !== null,
      (html.match(/aria-pressed="true"/gu) ?? []).length,
    ]).toStrictEqual([true, 1]);
  });
});

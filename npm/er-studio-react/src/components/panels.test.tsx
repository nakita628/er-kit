import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vite-plus/test";

import { CodeBlock } from "@/components/ui/code-block.js";
import { EnumView } from "@/components/ui/enum-view.js";
import { SidebarFrame } from "@/components/ui/sidebar-frame.js";
import type { LinkRenderer } from "@/types.js";
import { enumUses } from "@/utils/enum-uses.js";

import { DetailsPanel } from "./details-panel.js";
import { FieldsTableView } from "./fields-table-view.js";

/** A link as a plain anchor, its target written into the href. */
const link: LinkRenderer = ({ target, className, children }) => (
  <a href={`#${target.kind}:${"name" in target ? target.name : target.id}`} className={className}>
    {children}
  </a>
);

const MODEL = {
  primaryKey: null,
  fields: [
    {
      name: "id",
      kind: "scalar" as const,
      type: "Int",
      isList: false,
      isRequired: true,
      isId: true,
      isForeignKey: false,
      documentation: null,
      attributes: ["@id"],
    },
    {
      name: "role",
      kind: "enum" as const,
      type: "Role",
      isList: false,
      isRequired: false,
      isId: false,
      isForeignKey: false,
      documentation: "What they may do",
      attributes: [],
    },
  ],
};

describe("DetailsPanel", () => {
  test("lists the fields with their types, and leads a relation to the model at its other end", () => {
    const html = renderToStaticMarkup(
      <DetailsPanel
        model={MODEL}
        relations={[
          {
            id: "r",
            field: "posts",
            cardinality: "zero-many",
            other: { model: "Post", field: "author", cardinality: "one" },
            onDelete: null,
            manyToMany: false,
          },
        ]}
        indexes={[]}
        link={link}
      />,
    );
    expect([
      html.includes("Role?"),
      html.includes('href="#model:Post"'),
      html.includes("0..N"),
      html.includes("No block-level indexes"),
    ]).toStrictEqual([true, true, true, true]);
  });
});

describe("FieldsTableView", () => {
  test("leads a type to its enum when the schema has it", () => {
    const html = renderToStaticMarkup(
      <FieldsTableView
        names={{ models: [], enums: [{ name: "Role" }] }}
        model={MODEL}
        query=""
        link={link}
      />,
    );
    expect([html.includes('href="#enum:Role"'), html.includes("What they may do")]).toStrictEqual([
      true,
      true,
    ]);
  });
});

describe("SidebarFrame", () => {
  test("marks the page in use, lists the sections that have entries, and the status at its foot", () => {
    const html = renderToStaticMarkup(
      <SidebarFrame
        brand={{ name: "Studio", icon: null, target: { kind: "page", id: "home" } }}
        theme="light"
        onToggleTheme={() => undefined}
        onHide={() => undefined}
        pages={[
          {
            id: "schema",
            label: "Schema",
            icon: null,
            target: { kind: "page", id: "schema" },
            active: true,
          },
          {
            id: "sql",
            label: "SQL",
            icon: null,
            target: { kind: "page", id: "sql" },
            active: false,
          },
        ]}
        sections={[
          {
            title: "Models",
            items: [
              {
                id: "User",
                label: "User",
                icon: null,
                target: { kind: "model", name: "User" },
                active: false,
              },
            ],
          },
          { title: "Enums", items: [] },
        ]}
        status={[{ id: "watch", label: "Watching", state: "on" }]}
        link={link}
      />,
    );
    expect([
      html.includes("Models"),
      html.includes("Enums"),
      html.includes("Watching"),
      /bg-\(--erk-accent-soft\)[^"]*" ?>.*?Schema/u.test(html),
    ]).toStrictEqual([true, false, true, true]);
  });
});

describe("CodeBlock", () => {
  test("colours SQL by its parser", () => {
    expect(renderToStaticMarkup(<CodeBlock code="SELECT 1" language="sql" />)).toContain(
      '<span class="text-(--erk-tok-keyword)">SELECT</span>',
    );
  });
});

describe("EnumView", () => {
  test("lists the values with what the database stores, and leads each use to its model", () => {
    const html = renderToStaticMarkup(
      <EnumView
        value={{ name: "Role", dbName: null, values: [{ name: "ADMIN", dbName: "admin" }] }}
        uses={enumUses(
          [{ name: "User", fields: [{ name: "role", kind: "enum", type: "Role" }] }],
          "Role",
        )}
        link={link}
      />,
    );
    expect([
      html.includes("enum · 1 value"),
      html.includes("admin"),
      html.includes('href="#model:User"'),
      html.includes("Used by · 1"),
    ]).toStrictEqual([true, true, true, true]);
  });
});

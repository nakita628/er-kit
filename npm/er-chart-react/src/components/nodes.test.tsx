import { ReactFlowProvider } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vite-plus/test";

import type { SchemaEnum, SchemaField, SchemaModel } from "../schema.js";
import type { EnumNodeType, ModelHighlight, ModelNodeType, OpenNode } from "../types.js";
import { EnumNode } from "./enum-node.js";
import { ModelNode } from "./model-node.js";

/** The markup a card draws: pure, so its props are all it takes, and React Flow's store for the handles. */
function render(card: ReactNode) {
  return renderToStaticMarkup(<ReactFlowProvider>{card}</ReactFlowProvider>);
}

/** The props React Flow hands a node, around the data under test. */
function nodeProps<N extends ModelNodeType | EnumNodeType>(
  type: N["type"],
  data: N["data"],
  selected = false,
) {
  return {
    id: "card",
    type,
    data,
    selected,
    dragging: false,
    draggable: true,
    selectable: true,
    deletable: false,
    isConnectable: false,
    zIndex: 0,
    positionAbsoluteX: 0,
    positionAbsoluteY: 0,
  } as NodeProps<N>;
}

function field(name: string, extra: Partial<SchemaField> = {}): SchemaField {
  return {
    name,
    kind: "scalar",
    type: "String",
    isList: false,
    isRequired: true,
    isId: false,
    isForeignKey: false,
    documentation: null,
    ...extra,
  };
}

const USER: SchemaModel = {
  name: "User",
  dbName: "users",
  primaryKey: null,
  fields: [
    field("id", { type: "Int", isId: true, isUnique: true }),
    field("email", { isUnique: true }),
    field("name", { isRequired: false, documentation: "Shown on posts" }),
    field("role", { kind: "enum", type: "Role" }),
  ],
  indexes: [{ type: "normal", fields: ["name", "role"] }],
};

function model(highlight: ModelHighlight | null = null, onOpen: OpenNode = null, selected = false) {
  return render(
    <ModelNode
      {...nodeProps<ModelNodeType>(
        "model",
        { model: USER, fields: USER.fields, highlight, onOpen },
        selected,
      )}
    />,
  );
}

/** The text of every element whose class list holds `className`, in order. */
function textsOf(html: string, className: string) {
  const escaped = className.replaceAll(/[()[\].]/gu, String.raw`\$&`);
  return [...html.matchAll(new RegExp(`class="[^"]*${escaped}[^"]*"[^>]*>([^<]*)<`, "gu"))].map(
    (match) => match[1],
  );
}

describe("ModelNode", () => {
  test("names the model and the table it is stored in", () => {
    const html = model();
    expect([html.includes(">User<"), html.includes(">users<")]).toStrictEqual([true, true]);
  });

  test("writes every type as the export does", () => {
    expect(textsOf(model(), "text-[11px] text-(--erk-")).toStrictEqual([
      "Int",
      "String",
      "String?",
      "Role",
    ]);
  });

  test("writes an enum type in the enum colour", () => {
    expect(textsOf(model(), "text-(--erk-enum)")).toStrictEqual(["Role"]);
  });

  test("marks a unique column UK, but not the key, which is unique already", () => {
    expect(textsOf(model(), "bg-(--erk-unique)/15")).toStrictEqual(["UK"]);
  });

  test("writes the documentation of a field under its name", () => {
    expect(textsOf(model(), "text-[10.5px] leading-[14px]")).toStrictEqual(["Shown on posts"]);
  });

  test("lists the block-level indexes under the fields", () => {
    expect([textsOf(model(), "uppercase"), model().includes(">name, role<")]).toStrictEqual([
      ["UK", "index"],
      true,
    ]);
  });

  test("draws the open button only when there is something to open", () => {
    expect([
      model().includes('aria-label="Open User"'),
      model(null, () => undefined).includes('aria-label="Open User"'),
    ]).toStrictEqual([false, true]);
  });

  test("marks the columns a statement reads, and fades the rest", () => {
    const html = model({ dim: false, used: new Set(["email"]) });
    expect([
      (html.match(/title="Read by the statement"/gu) ?? []).length,
      (html.match(/text-\[12\.5px\] text-\(--erk-faint\)/gu) ?? []).length,
    ]).toStrictEqual([1, 3]);
  });

  test("steps the whole card back when the statement leaves it out", () => {
    expect(
      model({
        dim: true,
        used: new Set(),
      }),
    ).toContain("opacity-35");
  });

  test("rings the card when it is selected", () => {
    expect(model(null, null, true)).toContain("ring-[3px]");
  });
});

describe("EnumNode", () => {
  const ROLE: SchemaEnum = {
    name: "Role",
    dbName: null,
    values: [
      { name: "ADMIN", dbName: "admin" },
      { name: "MEMBER", dbName: null },
    ],
  };
  const html = render(
    <EnumNode {...nodeProps<EnumNodeType>("enum", { value: ROLE, onOpen: null })} />,
  );

  test("lists every value in the enum colour, with the name it is stored under", () => {
    expect([textsOf(html, "text-(--erk-enum)"), textsOf(html, "text-(--erk-faint)")]).toStrictEqual(
      [["ADMIN", "MEMBER"], ["admin"]],
    );
  });

  test("says it is an enum", () => {
    expect(html).toContain(">enum<");
  });
});

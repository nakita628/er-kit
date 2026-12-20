import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vite-plus/test";

import { Toc } from "@/components/ui/docs-toc.js";
import type { Docs } from "@/utils/docs.js";

import { Models } from "./docs-models.js";
import { Types } from "./docs-types.js";

const DOCS: Docs = {
  models: [
    {
      name: "User",
      documentation: "Someone who signs in",
      directives: [],
      fields: [
        {
          name: "id",
          type: "Int",
          bareTypeName: "Int",
          kind: "scalar",
          directives: ["@id"],
          documentation: null,
          required: true,
        },
        {
          name: "role",
          type: "Role",
          bareTypeName: "Role",
          kind: "enum",
          directives: [],
          documentation: null,
          required: true,
        },
      ],
      operations: [
        {
          name: "findMany",
          description: "Find zero or more Users",
          usage: "const users = await prisma.user.findMany()",
          inputs: [
            {
              name: "where",
              types: [{ type: "UserWhereInput", isList: false, location: "inputObjectTypes" }],
              required: false,
            },
          ],
          output: { type: "User", required: true, list: true },
        },
      ],
    },
  ],
  inputTypes: [
    {
      name: "UserWhereInput",
      fields: [
        {
          name: "id",
          types: [{ type: "Int", isList: false, location: "scalar" }],
          nullable: false,
        },
      ],
    },
  ],
  outputTypes: [],
  enumTypes: [{ name: "Role", values: ["ADMIN", "MEMBER"] }],
};

describe("the documentation", () => {
  test("writes each model with its fields and operations, the types linked to their sections", () => {
    const html = renderToStaticMarkup(<Models docs={DOCS} />);
    expect([
      html.includes('id="model-User-findMany"'),
      html.includes('href="#type-enum-Role"'),
      html.includes('href="#type-inputType-UserWhereInput"'),
      html.includes('<span class="text-(--erk-tok-keyword)">const</span>'),
    ]).toStrictEqual([true, true, true, true]);
  });

  test("lists the types and enums, a scalar as plain text", () => {
    const html = renderToStaticMarkup(<Types docs={DOCS} />);
    expect([
      html.includes('id="type-inputType-UserWhereInput"'),
      html.includes("Input Types · 1"),
      html.includes("ADMIN"),
      html.includes('href="#type-scalar'),
    ]).toStrictEqual([true, true, true, false]);
  });

  test("leads the table of contents to every section", () => {
    const html = renderToStaticMarkup(<Toc docs={DOCS} />);
    expect(
      ["#model-User-role", "#model-User-findMany", "#type-enum-Role"].map((href) =>
        html.includes(`href="${href}"`),
      ),
    ).toStrictEqual([true, true, true]);
  });
});

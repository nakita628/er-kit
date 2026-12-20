import { fieldDetail as engineDetail, fieldTypeLabel as engineTypeLabel } from "er-chart";
import { describe, expect, test } from "vite-plus/test";

import { fieldDetail, fieldTypeLabel, NOTE_PREFIXES } from "./labels.js";

const TYPED = [
  { type: "String", isList: false, isRequired: true },
  { type: "String", isList: false, isRequired: false },
  { type: "Post", isList: true, isRequired: true },
  { type: "Post", isList: true, isRequired: false },
  { type: "Int" },
  { type: "Int", isList: true },
  { type: "Int", isRequired: true },
  {},
] as const;

// Every attribute the drawings are known to carry, of each front end, and some they do not show.
const ATTRIBUTES = [
  ...NOTE_PREFIXES.map((prefix) => `${prefix}x)`),
  ".notNull()",
  ".primaryKey()",
  ".references(() => users.id)",
  ".unique()",
  "@id",
  "@unique",
  '@map("user_id")',
  "@relation(fields: [userId], references: [id])",
  "default(",
];

const DETAILED = [
  {},
  { documentation: null },
  { documentation: "" },
  { documentation: "The login." },
  { documentation: "  The login.  \nNot shown." },
  { documentation: "\nNot shown." },
  { documentation: "The login.\r\nNot shown." },
  { attributes: [] },
  { attributes: ATTRIBUTES },
  { attributes: ATTRIBUTES, documentation: "The login." },
  { attributes: [".notNull()", "@id"], documentation: "The login." },
  { attributes: ["@default(now())", "@db.Timestamptz(6)"], documentation: null },
  ...ATTRIBUTES.map((attribute) => ({ attributes: [attribute] })),
];

describe("the labels", () => {
  test("reads a field’s type as er-chart does", () => {
    expect(TYPED.map((field) => fieldTypeLabel(field))).toStrictEqual(
      TYPED.map((field) => engineTypeLabel({ name: "f", kind: "scalar", ...field })),
    );
  });

  test("marks a list and a nullable field", () => {
    expect(TYPED.slice(0, 3).map((field) => fieldTypeLabel(field))).toStrictEqual([
      "String",
      "String?",
      "Post[]",
    ]);
  });

  test("reads a field’s detail as er-chart does", () => {
    expect(DETAILED.map((field) => fieldDetail(field))).toStrictEqual(
      DETAILED.map((field) => engineDetail({ name: "f", kind: "scalar", ...field })),
    );
  });

  test("shows every note er-chart shows by default, and no other attribute", () => {
    expect(
      ATTRIBUTES.filter((attribute) => fieldDetail({ attributes: [attribute] }) !== ""),
    ).toStrictEqual(
      ATTRIBUTES.filter(
        (attribute) => engineDetail({ name: "f", kind: "scalar", attributes: [attribute] }) !== "",
      ),
    );
  });

  test("reads the notes by the schema’s own prefixes, as er-chart does", () => {
    const field = { attributes: ["@id", "@default(1)", "#note"], documentation: "The key." };
    expect([fieldDetail(field, ["#", "@id"]), fieldDetail(field, [])]).toStrictEqual([
      engineDetail({ name: "f", kind: "scalar", ...field }, ["#", "@id"]),
      engineDetail({ name: "f", kind: "scalar", ...field }, []),
    ]);
  });

  test("joins the notes and the first line of the doc comment", () => {
    expect(
      fieldDetail({
        attributes: ["@id", "@default(now())", "@db.Date"],
        documentation: "Made.\nx",
      }),
    ).toBe("@default(now()) @db.Date · Made.");
  });
});

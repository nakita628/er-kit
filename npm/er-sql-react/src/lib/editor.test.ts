import { describe, expect, test } from "vite-plus/test";

import type { EditorTable } from "./editor.js";
import { aliasesOf, clamp, fold, namedAt, namespaceOf, wordAround } from "./editor.js";

const USERS: EditorTable = {
  name: "users",
  detail: "User",
  columns: [
    { name: "id", detail: "Int" },
    { name: "email", detail: "String" },
  ],
};
const POSTS: EditorTable = {
  name: "Post",
  detail: "Post",
  columns: [
    { name: "id", detail: "Int" },
    { name: "title", detail: "String" },
  ],
};
const TABLES = [USERS, POSTS];

describe("clamp", () => {
  test("keeps a range inside the document, start before end", () => {
    expect([clamp({ start: -3, end: 99 }, 10), clamp({ start: 8, end: 2 }, 10)]).toStrictEqual([
      { start: 0, end: 10 },
      { start: 8, end: 8 },
    ]);
  });
});

describe("namespaceOf", () => {
  test("completes every table, and under it its columns with their types", () => {
    expect(namespaceOf([USERS])).toStrictEqual({
      users: {
        self: { label: "users", detail: "User", type: "class" },
        children: [
          { label: "id", detail: "Int", type: "property" },
          { label: "email", detail: "String", type: "property" },
        ],
      },
    });
  });
});

describe("aliasesOf", () => {
  test("reads every alias a table is written with, quoted or not", () => {
    const aliases = aliasesOf('SELECT * FROM users u JOIN "Post" AS p ON p.id = u.id', TABLES);
    expect([...aliases].map(([alias, table]) => [alias, table.name])).toStrictEqual([
      ["users", "users"],
      ["u", "users"],
      ["post", "Post"],
      ["p", "Post"],
    ]);
  });

  test("does not read a keyword after the table as its alias", () => {
    expect([...aliasesOf("SELECT * FROM users WHERE id = 1", TABLES).keys()]).toStrictEqual([
      "users",
    ]);
  });
});

describe("wordAround and fold", () => {
  test("finds the word at an offset, and nothing between words", () => {
    expect([wordAround("u.email = 1", 4), wordAround("a = b", 2)]).toStrictEqual([
      { start: 2, end: 7 },
      null,
    ]);
  });

  test("compares names unquoted and case-folded", () => {
    expect([fold('"Post"'), fold("`Users`")]).toStrictEqual(["post", "users"]);
  });
});

describe("namedAt", () => {
  const text = 'SELECT u.email, title FROM users u JOIN "Post" p ON p.id = u.id';

  test("names a table by its name", () => {
    const line = text;
    expect(namedAt(text, line, line.indexOf("users") + 1, TABLES)).toStrictEqual({
      kind: "table",
      table: USERS,
      range: { start: line.indexOf("users"), end: line.indexOf("users") + 5 },
    });
  });

  test("resolves a qualified column through its alias", () => {
    const named = namedAt(text, text, text.indexOf("email"), TABLES);
    expect([
      named?.kind,
      named?.table.name,
      named?.kind === "column" ? named.column.name : null,
    ]).toStrictEqual(["column", "users", "email"]);
  });

  test("resolves a bare column through the tables the text reads", () => {
    const named = namedAt(text, text, text.indexOf("title"), TABLES);
    expect([
      named?.table.name,
      named?.kind === "column" ? named.column.detail : null,
    ]).toStrictEqual(["Post", "String"]);
  });

  test("names nothing the schema does not know", () => {
    expect(namedAt("SELECT nope FROM users", "SELECT nope FROM users", 8, TABLES)).toBeNull();
  });
});

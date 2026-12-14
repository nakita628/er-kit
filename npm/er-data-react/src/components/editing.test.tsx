import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vite-plus/test";

import type { DataField } from "../types.js";
import { CellInput } from "./cell-input.js";
import { DataCards } from "./data-cards.js";
import { DataGridView } from "./data-grid-view.js";

const ID: DataField = {
  name: "id",
  input: "integer",
  isRequired: true,
  isId: true,
  isGenerated: true,
};
const EMAIL: DataField = { name: "email", input: "text", isRequired: true, isId: false };
const ROLE: DataField = {
  name: "role",
  input: "enum",
  isRequired: false,
  isId: false,
  options: ["ADMIN", "MEMBER"],
};
const FIELDS: readonly DataField[] = [ID, EMAIL, ROLE];
const ROWS = [
  { id: 1, email: "alice@example.com", role: "ADMIN" },
  { id: 2, email: "bob@example.com", role: null },
];

function noop() {
  return undefined;
}

describe("CellInput", () => {
  test("offers an enum’s values, and NULL where the column allows it", () => {
    const html = renderToStaticMarkup(<CellInput field={ROLE} value="" onChange={noop} />);
    expect([
      html.startsWith("<select"),
      html.includes(">NULL</option>"),
      html.includes(">MEMBER</option>"),
    ]).toStrictEqual([true, true, true]);
  });

  test("shows a phone the number pad for a whole number, and marks a value that is wrong", () => {
    const html = renderToStaticMarkup(
      <CellInput field={ID} value="4.2" error="A whole number" onChange={noop} />,
    );
    expect([
      html.includes('inputMode="numeric"'),
      html.includes('aria-invalid="true"'),
    ]).toStrictEqual([true, true]);
  });
});

describe("DataGridView", () => {
  function grid(editing: { id: string; field: string; text: string; error: string | null } | null) {
    return renderToStaticMarkup(
      <DataGridView
        fields={FIELDS}
        rows={ROWS}
        rowKey={["id"]}
        selected={new Set(['{"id":1}'])}
        onSelectedChange={noop}
        editing={editing}
        onEdit={noop}
        onEditChange={noop}
        onEditCommit={noop}
        onEditCancel={noop}
        query=""
        editable
        empty={<p>none</p>}
      />,
    );
  }

  test("offers to edit every cell, and to pick every row", () => {
    const html = grid(null);
    expect([
      (html.match(/aria-label="Edit /gu) ?? []).length,
      html.includes('aria-label="Select every row on this page"'),
    ]).toStrictEqual([6, true]);
  });

  test("draws the box over the cell being edited, with what has been typed", () => {
    const html = grid({ id: '{"id":2}', field: "email", text: "bobby@example.com", error: null });
    expect([
      html.includes('value="bobby@example.com"'),
      (html.match(/aria-label="Edit /gu) ?? []).length,
    ]).toStrictEqual([true, 5]);
  });
});

describe("DataCards", () => {
  test("draws a card per row, each with Edit and Delete when the table can be changed", () => {
    const html = renderToStaticMarkup(
      <DataCards
        fields={FIELDS}
        rows={ROWS}
        rowKey={["id"]}
        query=""
        editable
        onEditRow={noop}
        onDeleteRows={noop}
        empty={<p>none</p>}
      />,
    );
    expect([
      (html.match(/<details/gu) ?? []).length,
      (html.match(/>Edit</gu) ?? []).length,
      (html.match(/>Delete</gu) ?? []).length,
    ]).toStrictEqual([2, 2, 2]);
  });
});

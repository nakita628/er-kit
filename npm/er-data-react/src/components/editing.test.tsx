import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vite-plus/test";

import { CellInput } from "@/components/ui/cell-input.js";
import type { DataField } from "@/types.js";

import { DataCards } from "./data-cards.js";
import { DataGridView } from "./data-grid-view.js";
import { DataToolbar } from "./data-toolbar.js";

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
  function grid(
    editing: { id: string; field: string; text: string; error: string | null } | null,
    copy = false,
  ) {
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
        onCopy={copy ? noop : undefined}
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

  test("offers to copy every cell when told how, beside the pencil", () => {
    expect(
      [grid(null), grid(null, true)].map(
        (html) => (html.match(/aria-label="Copy /gu) ?? []).length,
      ),
    ).toStrictEqual([0, 6]);
  });

  test("marks each cell with its row and its column, for the keys to find it", () => {
    expect(grid(null)).toContain('data-erk-row="{&quot;id&quot;:2}" data-erk-field="email"');
  });
});

describe("DataToolbar", () => {
  function toolbar(onExport: (() => void) | undefined) {
    return renderToStaticMarkup(
      <DataToolbar
        search=""
        onSearchChange={noop}
        columns={["id", "email"]}
        hidden={new Set()}
        onHiddenChange={noop}
        onExport={onExport}
        editable={false}
        selectedCount={0}
        onAdd={noop}
        onDeleteSelected={noop}
        isLoading={false}
      />,
    );
  }

  test("offers to take the page away when told how", () => {
    expect(
      [toolbar(undefined), toolbar(noop)].map((html) => html.includes(">Copy<")),
    ).toStrictEqual([false, true]);
  });

  test("has a search box the / key can find", () => {
    expect(toolbar(undefined)).toContain('type="search"');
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
